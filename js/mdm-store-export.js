/* 门店导出字段与档案取值，供订单、售后及清分共用。 */
(function (global) {
  var fields = [
    { key: 'storeName', label: '门店名称', extra: true },
    { key: 'storeShortName', label: '门店简称', extra: true },
    { key: 'businessLine', label: '事业线', extra: true },
    { key: 'brand', label: '品牌', extra: true }
  ];

  function text(value) {
    var result = String(value == null ? '' : value).trim();
    return /^(?:-|—|--)$/.test(result) ? '' : result;
  }

  async function loadStoreLookup() {
    var byCode = new Map();
    var byName = new Map();
    var response = await fetch('mdm_archive_store.html');
    if (!response.ok) throw new Error('无法读取门店档案');
    var archive = new DOMParser().parseFromString(await response.text(), 'text/html');
    archive.querySelectorAll('.store-archive-table tbody tr').forEach(function (row) {
      var code = text(row.cells[0].textContent);
      var name = text(row.cells[2].textContent);
      var store = { code: code, name: name, shortName: row.dataset.shortName,
        businessLine: row.dataset.bizLine, brand: row.dataset.brandName };
      byCode.set(code, store);
      byName.set(name, store);
    });
    var site = global.MdmStoreSiteSlot;
    var linkedByName = new Map();
    if (site) {
      site.listLinked().forEach(function (store) {
        if (store.storeName) linkedByName.set(store.storeName, store);
      });
    }
    return function (input) {
      var name = text(input.storeName);
      var code = text(input.storeCode) || text(input.storeId);
      var archived = byCode.get(code) || byName.get(name) || {};
      var linked = site && (site.getByStore(archived.code || code) || linkedByName.get(name));
      var storeName = text(linked && linked.storeName) || text(archived.name) || name;
      return {
        storeCode: text(archived.code) || code,
        storeName: storeName,
        storeShortName: text(input.storeShortName) ||
          text(linked && site.getShortName(linked.storeCode)) || text(archived.shortName) || storeName,
        businessLine: text(input.businessLine) || text(archived.businessLine),
        brand: text(input.brand) || text(archived.brand)
      };
    };
  }

  function toCsv(fields, records) {
    function escape(value) {
      var cell = String(value == null ? '' : value);
      return /[",\n\r]/.test(cell) ? '"' + cell.replace(/"/g, '""') + '"' : cell;
    }
    var header = fields.map(function (field) { return escape(field.label); }).join(',');
    var lines = records.map(function (record) {
      return fields.map(function (field) { return escape(record[field.key]); }).join(',');
    });
    return '\ufeff' + [header].concat(lines).join('\r\n');
  }

  global.MdmStoreExport = { fields: fields, loadStoreLookup: loadStoreLookup, toCsv: toCsv };
})(window);
