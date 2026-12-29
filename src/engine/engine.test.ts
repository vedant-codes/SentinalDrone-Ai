import {test,expect} from 'vitest';
import {TESTS} from './tests';
test.each(TESTS)('%s',(_n,fn)=>expect(fn()).toBe(true));
