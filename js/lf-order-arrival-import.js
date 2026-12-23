(function () {
  'use strict';

  const arrival = window.LfArrival;
  const XLSX = window.XLSX;
  const columns = {
    members: ['来源会员 ID', '姓名', '购卡手机号'],
    cards: ['来源卡标识', '来源订单号', '来源会员 ID', '购卡手机号', '购卡门店编码', '卡种', '权益卡名称',
      '有效期至', '卡状态', '可用服务', '切换时剩余次数']
  };
  const headerAliases = {
    '来源会员 ID': ['会员 ID', '会员ID', '食亨会员ID', '食亨会员 ID'],
    '姓名': ['会员姓名', '会员名称'],
    '购卡手机号': ['手机号', '会员手机号'],
    '来源卡标识': ['卡实例 ID', '卡实例ID', '权益卡编号', '权益卡ID'],
    '来源订单号': ['业务订单号', '订单号'],
    '购卡门店编码': ['购卡门店', '门店编码', '归属门店'],
    '卡种': ['权益卡类型'],
    '权益卡名称': ['卡名', '权益卡名'],
    '有效期至': ['有效期', '到期日', '到期时间'],
    '卡状态': ['权益卡状态'],
    '可用服务': ['服务项目', '权益内容'],
    '切换时剩余次数': ['剩余次数', '可用次数']
  };

  function exportWorkbook(name, sheetName, rows) {
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet(rows), sheetName);
    XLSX.writeFile(book, name + '.xlsx');
  }

  async function readFile(file, type) {
    const excel = /\.xls[x]?$/i.test(file.name);
    const book = excel
      ? XLSX.read(await file.arrayBuffer(), { type: 'array' })
      : XLSX.read((await file.text()).replace(/^\uFEFF/, ''), { type: 'string', raw: true });
    const rows = XLSX.utils.sheet_to_json(book.Sheets[book.SheetNames[0]], { defval: '' });
    if (!rows.length) throw new Error('文件里没有可导入的数据行。');
    const names = columns[type];
    return rows.map((row, index) => {
      const headers = Object.fromEntries(Object.keys(row).map((name) => [normalize(name), name]));
      const fields = names.map((name) => {
        const actual = [name, ...(headerAliases[name] || [])].map(normalize).find((key) => key in headers);
        const value = row[headers[actual]];
        if (excel && name === '有效期至' && typeof value === 'number') {
          const date = XLSX.SSF.parse_date_code(value, { date1904: book.Workbook?.WBProps?.date1904 });
          return date ? [date.y, date.m, date.d].join('-') : '';
        }
        return String(value ?? '').trim();
      });
      return { row: (row.__rowNum__ ?? index + 1) + 1, fields };
    });
  }

  function normalize(value) {
    return value.trim().replace(/\s+/g, '').toLowerCase();
  }

  function normalizeDate(value) {
    const match = value.match(/^(\d{4})[-/年](\d{1,2})[-/月](\d{1,2})(?:日|\s|T|$)/);
    if (!match) return '';
    const date = match[1] + '-' + match[2].padStart(2, '0') + '-' + match[3].padStart(2, '0');
    const parsed = new Date(date + 'T00:00:00Z');
    return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date ? date : '';
  }

  function verifyMembers(data, fields) {
    const [id, name, phone] = fields;
    if (!id || !name || !/^1\d{10}$/.test(phone)) throw new Error('请填写来源会员 ID、姓名和 11 位购卡手机号。');
    const existing = data.members.find((member) => member.id === id);
    const candidates = data.members.filter((member) => member.phone === phone && member.id !== id);
    if (candidates.length > 1 || candidates.some((member) => !member.id.startsWith('MANUAL-'))) {
      throw new Error('此手机号已关联其他来源会员，请人工核对。');
    }
    const manual = candidates[0];
    if (manual) {
      for (const item of [...data.cards, ...data.orders]) {
        if (item.memberId === manual.id) item.memberId = id;
      }
      data.members.splice(data.members.indexOf(manual), 1);
    }
    if (existing) Object.assign(existing, { name, phone });
    else data.members.push({ id, name, phone });
    return id;
  }

  function verifyCards(data, fields) {
    const [id, sourceOrder, sourceMember, phone, storeCode, type, name, expiryValue, status, serviceText, openingValue] = fields;
    const store = arrival.storeById(storeCode) || window.UaStoreSwitch.CATALOG.find((item) => item.name === storeCode);
    const expiry = normalizeDate(expiryValue);
    const services = Array.from(new Set(serviceText.split(/[、,，;；\n]/).map((service) => service.trim()).filter(Boolean)));
    const opening = Number(openingValue);
    if (!id || !store || !type || !name || !expiry || !['有效', '失效'].includes(status) ||
        !services.length || !openingValue || !Number.isSafeInteger(opening) || opening < 0) {
      throw new Error('请核对卡标识、门店、卡种、卡名、有效期、卡状态、服务和剩余次数。');
    }
    const matches = data.members.filter((member) => sourceMember ? member.id === sourceMember : phone && member.phone === phone);
    if (matches.length !== 1 || (phone && matches[0].phone !== phone)) throw new Error('会员关联失败，请先导入或核对会员档案。');
    const memberId = matches[0].id;
    const existing = data.cards.find((card) => card.id === id);
    if (existing && (existing.memberId !== memberId || existing.storeId !== store.id)) throw new Error('此卡标识已关联其他会员或门店，请核对。');
    const details = { id, sourceOrder, memberId, storeId: store.id, type, name, expiry, status, services };
    if (existing) Object.assign(existing, details);
    else data.cards.push({ ...details, opening });
    return id;
  }

  function checkRows(data, type, rows) {
    const seen = new Set();
    const verify = type === 'members' ? verifyMembers : verifyCards;
    return rows.map(({ row, fields }) => {
      const id = fields[0];
      try {
        if (seen.has(id)) throw new Error('文件内标识重复，保留首个通过校验的记录。');
        verify(data, fields);
        seen.add(id);
        return { row, id, message: '通过', passed: true };
      } catch (error) {
        return { row, id, message: error.message, passed: false };
      }
    });
  }

  window.LfArrivalImport = { columns, exportWorkbook, readFile, checkRows };
})();
