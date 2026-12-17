import assert from 'assert';
import AxiosHeaders from '../../../lib/core/AxiosHeaders.js';
import {
  sanitizeHeaderValue,
  sanitizeByteStringHeaderValue,
  toByteStringHeaderObject
} from '../../../lib/helpers/sanitizeHeaderValue.js';

describe('helpers::sanitizeHeaderValue', function () {
  it('should remove invalid header characters', function () {
    assert.strictEqual(sanitizeHeaderValue('ok\r\nInjected: yes'), 'okInjected: yes');
    assert.strictEqual(sanitizeHeaderValue('ok\x01bad'), 'okbad');
    assert.strictEqual(sanitizeHeaderValue('ok\x00\x7fbad'), 'okbad');
  });

  it('should remove boundary whitespace', function () {
    assert.strictEqual(sanitizeHeaderValue(' value\t'), 'value');
  });

  it('should keep inner horizontal tabs', function () {
    assert.strictEqual(sanitizeHeaderValue('a\tb'), 'a\tb');
  });

  it('should sanitize array values recursively', function () {
    assert.deepStrictEqual(
      sanitizeHeaderValue([' safe=1 ', 'unsafe=1\nInjected: true']),
      ['safe=1', 'unsafe=1Injected: true']
    );
  });

  it('should preserve non-control Unicode characters', function () {
    assert.strictEqual(sanitizeHeaderValue('请求\r\n用户'), '请求用户');
  });
});

describe('helpers::sanitizeByteStringHeaderValue', function () {
  it('should remove characters outside the byte-string range', function () {
    assert.strictEqual(sanitizeByteStringHeaderValue('ok\r\nInjected: yes'), 'okInjected: yes');
    assert.strictEqual(sanitizeByteStringHeaderValue('请求用户'), '');
    assert.strictEqual(sanitizeByteStringHeaderValue('naïve'), 'naïve');
  });

  it('should strip unicode line and paragraph separators', function () {
    assert.strictEqual(sanitizeByteStringHeaderValue('ok  Injected: yes'), 'okInjected: yes');
  });
});

describe('helpers::toByteStringHeaderObject', function () {
  it('should return byte-safe header values without injected headers', function () {
    const headers = new AxiosHeaders();

    headers['x-test'] = 'ok\r\nInjected: yes';
    headers['x-name'] = '请求用户';
    headers['set-cookie'] = ['a=1', 'b=2\r\nInjected: yes'];

    const result = toByteStringHeaderObject(headers);

    assert.strictEqual(result['x-test'], 'okInjected: yes');
    assert.strictEqual(result['x-name'], '');
    assert.deepStrictEqual(result['set-cookie'], ['a=1', 'b=2Injected: yes']);
    assert.strictEqual(Object.prototype.hasOwnProperty.call(result, 'Injected'), false);
  });
});
