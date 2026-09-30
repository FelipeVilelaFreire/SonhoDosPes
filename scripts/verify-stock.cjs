const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
const executable = source.replace(
    /\}\)\(\);\s*$/,
    'globalThis.testStock = { parseCSV, collectAllSizes, isAllSoldOut, getTotalStock }; })();'
);
const context = {
    document: { documentElement: { lang: 'pt-BR' }, readyState: 'loading', getElementById: () => null, addEventListener() {} },
    window: { SDP_LOCALES: { 'pt-BR': { prices: {}, stock: {} } }, addEventListener() {} },
};
vm.runInNewContext(executable, context);
const { parseCSV, collectAllSizes, isAllSoldOut, getTotalStock } = context.testStock;

const header = 'PRODUTO,PREÇO,PRECO_SITE,PRECO_LOJA,CORREDOR,ARMARIO,PRATELEIRA,QTD,U,35,UNIDADE,DESC_PRODUTO,DESC_COR_PRODUTO';
const products = parseCSV([
    header,
    '43003,"239,9","239,9","239,9",1,Extra escada,n/a,1,1,0,UN,BOLSA SINT P NAPA 25220B MACOO,PRETA',
    '43003,"239,9","239,9","239,9",1,Extra escada,n/a,2,2,0,UN,BOLSA SINT P NAPA 25220B MACOO,COTTON',
    '43003,"239,9","239,9","239,9",1,Extra escada,n/a,1,1,0,UN,BOLSA SINT P NAPA 25220B MACOO,EXPRESSO',
    '43004,"239,9","239,9","239,9",1,Extra escada,n/a,2,0,0,UN,OUTRA BOLSA,PRETA',
    '50001,100,100,100,1,A,1,8,0,2,PAR,SAPATO,PRETA',
    '50002,100,100,100,1,A,1,3,0,0,UN,CINTO,P',
    '50003,100,100,100,1,A,1,3,3,0,UN,CARTEIRA,PRETA',
].join('\n'));

const bolsa = products.find(product => product.codigo === '43003');
assert.deepEqual(Array.from(bolsa.cores, color => [color.nome, color.tamanhos.U]), [
    ['PRETA', 1], ['COTTON', 2], ['EXPRESSO', 1],
]);
assert.deepEqual(Array.from(collectAllSizes(bolsa)), ['U']);
assert.equal(bolsa.cores[0].tamanhos.QTD, undefined);
assert.equal(getTotalStock(bolsa), 4);
assert.equal(isAllSoldOut(bolsa), false);
assert.equal(products.find(product => product.codigo === '43004').cores[0].tamanhos.QTD, 2);

const sapato = products.find(product => product.codigo === '50001');
assert.equal(sapato.cores[0].tamanhos['35'], 2);
assert.equal(sapato.cores[0].tamanhos.QTD, undefined);
assert.equal(getTotalStock(sapato), 2);

const cinto = products.find(product => product.codigo === '50002');
assert.equal(cinto.cores[0].tamanhos.QTD, 3);
assert.deepEqual(Array.from(collectAllSizes(cinto)), ['QTD']);
const carteira = products.find(product => product.codigo === '50003');
assert.equal(carteira.cores[0].tamanhos.U, 3);
assert.equal(carteira.cores[0].tamanhos.QTD, undefined);

console.log('Stock parsing OK');
