// Writes the editable, self-contained master SVGs (sample content) to 01_templates/.
import fs from 'node:fs';
import { readCategories, categoryContent, productContent, readProducts } from './content.mjs';
import { buildSvg, TEMPLATE_VERSION } from './template.mjs';

const matrix = JSON.parse(fs.readFileSync('00_sources/category_matrix_doc02.json', 'utf8'));
const cat = readCategories().find((c) => c.page_id === 'P006');
const prod = readProducts().find((p) => p.sap_article_number === 'SAP-MSP-TYP-13-13N-CAR-CER-NBR-D20');
fs.mkdirSync('01_templates/category_master', { recursive: true });
fs.mkdirSync('01_templates/product_master', { recursive: true });
fs.writeFileSync('01_templates/category_master/category_master.svg', buildSvg('category', categoryContent(cat, matrix.find((m) => m.page_id === 'P006'))));
fs.writeFileSync('01_templates/product_master/product_master.svg', buildSvg('product', productContent(prod)));
fs.writeFileSync('01_templates/VERSION', TEMPLATE_VERSION + '\n');
console.log('exported template', TEMPLATE_VERSION);
