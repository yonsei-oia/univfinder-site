const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

// 이용안내(/terms) 4항과, 엑셀 다운로드에 함께 들어가는 이용조건 시트는 같은 기준을 말해야 한다.
// 기준(20261230 대표 결정): 링크는 자유, 데이터를 옮겨 싣는 이용은 허가하지 않는다. "사전 문의" 안내는 두지 않는다.
const terms = fs.readFileSync(path.join(__dirname, '..', 'terms.html'), 'utf8');
const src = fs.readFileSync(path.join(__dirname, '..', 'index.src.html'), 'utf8');

function section(n) {
    const a = terms.indexOf('<h2>' + n + '.');
    const b = terms.indexOf('</section>', a);
    assert.ok(a > 0 && b > a, n + '항을 찾지 못했다');
    return terms.slice(a, b);
}
const enBody = s => (s.match(/<p class="en-body">([\s\S]*?)<\/p>/) || [])[1] || '';

test('terms §4 no longer invites a prior inquiry for secondary use', () => {
    const s = section(4);
    assert.ok(!/사전에 국제처로 문의/.test(s), '국문에 "사전에 국제처로 문의"가 남아 있다');
    assert.ok(!/in advance/i.test(s), '영문에 "in advance"가 남아 있다');
    assert.ok(!/2차적으로 활용/.test(s), '국문에 "2차적으로 활용"이 남아 있다');
});

test('terms §4 says links are free, in Korean and in English', () => {
    const s = section(4);
    assert.ok(/링크는 별도 허가 없이 자유롭게/.test(s), '국문 링크 허용 문장이 없다');
    assert.ok(/freely link to this site/.test(enBody(s)), '영문 링크 허용 문장이 없다');
});

test('terms §4 says copying the data into another app, site or file is not permitted, in both languages', () => {
    const s = section(4);
    assert.ok(/옮겨 싣는 방식의 이용은[^<]*허가하지 않/.test(s), '국문 불허 문장이 없다');
    assert.ok(/개별 신청 절차도 두고 있지 않습니다/.test(s), '국문 "신청 절차 없음" 문장이 없다');
    assert.ok(/does not permit copying the data on this site/.test(enBody(s)), '영문 불허 문장이 없다');
    assert.ok(/no individual application process/.test(enBody(s)), '영문 "신청 절차 없음" 문장이 없다');
});

test('terms §4 keeps personal viewing and downloading out of the ban', () => {
    const s = section(4);
    assert.ok(/본인의 지원 준비를 위하여 열람하거나 내려받는 것은 이에 해당하지 않습니다/.test(s));
    assert.ok(/for your own application is not affected/.test(enBody(s)));
});

test('terms §4 English has no contractions', () => {
    assert.ok(!/\b\w+(n't|'re|'ll|'ve)\b/.test(enBody(section(4))));
});

test('terms page shows a last-revised date next to the effective date', () => {
    assert.match(terms, /시행일 Effective date: 2026년 8월 1일 \(2026-08-01\) &middot; 최종 개정 Last revised: 2026년 12월 \d+일 \(2026-12-\d\d\)/);
});

test('download terms sheet matches §4: no prior-inquiry line, link-only line instead', () => {
    assert.ok(!/사전에 국제처로 문의/.test(src), '다운로드 이용조건 시트에 "사전에 국제처로 문의"가 남아 있다');
    assert.ok(!/For citation or secondary use, contact/.test(src), '다운로드 이용조건 시트 영문에 문의 안내가 남아 있다');
    assert.ok(/\['3', '국제처 사이트로 연결하는 링크는 자유롭게 사용하실 수 있습니다\. 본 파일의 데이터를 다른 앱·사이트·파일에 옮겨 싣는 방식의 이용은 허가하지 않습니다\.'\]/.test(src));
    assert.ok(/You may freely link to the OIA site; copying this data into another app, website, or file is not permitted\./.test(src));
});

test('terms §6 takes questions about the terms only, not data-use permission requests', () => {
    const s = section(6);
    assert.ok(!/데이터 이용 허가/.test(s), '6항에 "데이터 이용 허가"가 남아 있다');
    assert.ok(/<p>본 이용안내에 관한 문의는 아래로 연락하여 주시기 바랍니다\.<\/p>/.test(s), '6항 새 문장이 없다');
    assert.ok(/mailto:ysoia@yonsei\.ac\.kr/.test(s), '6항 문의 메일이 없다');
});
