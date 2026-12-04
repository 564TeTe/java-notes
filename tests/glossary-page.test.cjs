const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
function setup(){
    const context=vm.createContext({console,document:{addEventListener(){}},window:{},GlossaryCore:require('../glossary-core.js')});
    context.window=context;
    for(const file of ['glossary-data.js','glossary.js']) vm.runInContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),context);
    return code=>vm.runInContext(code,context);
}
test('glossary renders only names and definitions and combines independent filters',()=>{
    const run=setup();
    run('glossaryState.search="AOP"; glossaryState.category="spring";');
    const html=run('renderGlossaryResults()');
    assert.match(html,/<h2>AOP<\/h2>/);
    assert.doesNotMatch(html,/sourceIds|selectionOrigin|来源|参考文献/);
    run('glossaryState.search="thread pool"; glossaryState.category="concurrency";');
    assert.match(run('renderGlossaryResults()'),/<h2>线程池<\/h2>/);
    run('glossaryState.search="zzzz不存在";');
    assert.match(run('renderGlossaryResults()'),/没有匹配的术语/);
});

test('glossary category counts agree with the indexed terms and rendered enterprise results', () => {
    const run = setup();
    const data = run('GLOSSARY_DATA');
    const index = run('glossaryIndex');
    assert.equal(index.terms.length, data.termCount);
    assert.equal(index.categories.length, data.categoryCount);
    assert.equal(new Set(index.terms.map(term => term.id)).size, data.termCount);
    assert.equal(new Set(index.categories.map(category => category.id)).size, data.categoryCount);
    assert.equal(index.categories.reduce((sum, category) => sum + category.count, 0), data.termCount);
    for (const category of index.categories) {
        assert.equal(index.search('', category.id).length, category.count, category.id);
    }

    const enterprise = index.categories.find(category => category.id === 'enterprise');
    assert.ok(enterprise?.count > 0);
    const knownSources = new Set(data.sources.map(source => source.id));
    assert.ok(enterprise.sourceIds?.length > 0 && enterprise.sourceIds.every(id => knownSources.has(id)));
    for (const term of index.search('', 'enterprise')) {
        assert.ok(term.definition.trim(), term.id);
        assert.ok(term.sourceIds?.length > 0 && term.sourceIds.every(id => knownSources.has(id)), term.id);
    }

    run('glossaryState.category="enterprise";');
    const html = run('renderGlossary()');
    assert.match(html, /<option value="enterprise" selected>/);
    assert.ok(html.includes(`<p class="glossary-count" role="status">${enterprise.count} 个术语</p>`));
    assert.equal(Array.from(html.matchAll(/class="glossary-entry"/g)).length, enterprise.count);
});

test('enterprise abbreviations and full names find the same terms in search and lookup', () => {
    const run = setup();
    const data = run('GLOSSARY_DATA');
    const index = run('glossaryIndex');
    const aliases = [
        ['ERP', '企业资源计划', 'Enterprise Resource Planning'],
        ['SRM', '供应商关系管理', 'Supplier Relationship Management'],
        ['MES', '制造执行系统', 'Manufacturing Execution System'],
        ['OA', '办公自动化', 'Office Automation'],
        ['PLM', '产品生命周期管理', 'Product Lifecycle Management']
    ];
    const normalize = label => label.normalize('NFKC').replace(/\s+/g, '').toLowerCase();

    for (const [abbreviation, chinese, english] of aliases) {
        const name = `${abbreviation}（${chinese}）`;
        const term = index.search(name, 'enterprise')[0];
        assert.equal(term?.term, name);
        assert.equal(index.get(term.id), term);
        for (const query of [abbreviation, abbreviation.toLowerCase(), chinese, english]) {
            assert.equal(index.search(query, 'enterprise')[0]?.id, term.id, query);
            assert.equal(index.search(query, 'all')[0]?.id, term.id, query);
        }
        for (const alias of [abbreviation, chinese, english]) {
            assert.ok(term.aliases.some(value => normalize(value) === normalize(alias)), `${name} has the alias ${alias}`);
        }
        for (const label of [term.term, ...term.aliases]) {
            assert.equal(data.lookup[normalize(label)], term.id, label);
        }
        assert.ok(!index.search(abbreviation, 'spring').some(result => result.id === term.id));

        run(`glossaryState.category="enterprise"; glossaryState.search=${JSON.stringify(abbreviation.toLowerCase())};`);
        assert.ok(run('renderGlossaryResults()').includes(`<h2>${name}</h2>`));
    }
});

test('BOM is searchable in both categories but highlights only when the meaning is specified', () => {
    const run = setup();
    const data = run('GLOSSARY_DATA');
    const index = run('glossaryIndex');
    const material = index.search('BOM', 'enterprise')[0];
    const maven = index.search('BOM', 'engineering')[0];
    assert.equal(material?.term, 'BOM（物料清单）');
    assert.equal(maven?.term, 'Maven BOM（依赖版本清单）');
    assert.match(material.definition, /物料|原材料|零部件/);
    assert.match(maven.definition, /依赖.*版本|版本.*依赖/);
    const meanings = new Set([material.id, maven.id]);
    assert.deepEqual(new Set(index.search('bom', 'all').slice(0, 2).map(term => term.id)), meanings);
    assert.equal(data.lookup.bom, undefined);
    assert.deepEqual(new Set(data.ambiguousLookup.bom), meanings);
    assert.equal(index.match('BOM').length, 0);

    const text = `${material.term}和${maven.term}`;
    const matches = Array.from(index.match(text), ({ start, end, termId }) => [text.slice(start, end), termId]);
    assert.deepEqual(matches, [[material.term, material.id], [maven.term, maven.id]]);
});

test('glossary markup escapes supplied names and definitions',()=>{
    const run=setup();
    run('glossaryState.search=""; glossaryState.category="all"; glossaryIndex.search=()=>[{id:"test",term:"<img>",definition:"<script>alert(1)</script>"}];');
    const html=run('renderGlossaryResults()');
    assert.ok(html.includes('&lt;img&gt;'));
    assert.ok(html.includes('&lt;script&gt;'));
    assert.doesNotMatch(html,/<img>|<script>/);
});
