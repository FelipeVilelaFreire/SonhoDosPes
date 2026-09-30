const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
const executable = source.replace(/\}\)\(\);\s*$/, 'globalThis.testParseCSV = parseCSV; })();');
const context = {
    document: { documentElement: { lang: 'pt-BR' }, readyState: 'loading', getElementById: () => null, addEventListener() {} },
    window: { SDP_LOCALES: { 'pt-BR': { prices: {} } }, addEventListener() {} },
};
vm.runInNewContext(executable, context);

const header = 'PRODUTO,PREÇO,PRECO_SITE,PRECO_LOJA,CORREDOR,ARMARIO,PRATELEIRA,QTD,33,DESC_PRODUTO,DESC_COR_PRODUTO';
const product = context.testParseCSV(`${header}\n12345,"1.299,90",999.90,"899,90",A,2,3,8,2,Sapato,Preto`)[0];
assert.equal(product.precoLoja, 899.90);
assert.equal(product.precoSite, 999.90);
assert.equal(product.precoOriginal, 1299.90);
assert.equal(product.preco, 899.90);
assert.equal(product.cores[0].tamanhos['33'], 2);
assert.equal(product.cores[0].tamanhos.QTD, undefined);

const withoutStore = context.testParseCSV(`${header}\n12345,259.90,239.90,,A,2,3,8,2,Sapato,Preto`)[0];
assert.equal(withoutStore.precoLoja, 0);
assert.equal(withoutStore.preco, 239.90);

const legacy = context.testParseCSV('PRODUTO,PRECO_VENDA,33,DESC_PRODUTO\n12345,259.90,2,Sapato')[0];
assert.equal(legacy.precoOriginal, 259.90);
assert.equal(legacy.preco, 259.90);

console.log('Price parsing OK');
