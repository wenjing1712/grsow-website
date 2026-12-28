import { describe, expect, it } from 'vitest';
import { siteSchema } from '~/lib/schema';

/** 只测 footer 这一段的边界：备案号是上线前最后才拿到的信息，格式写错不能等到审核时才发现 */
describe('siteSchema.footer', () => {
  const footer = siteSchema.shape.footer;
  const POLICE_CODE = '63073978ddeaeaed2135e9228c946cc5';

  it('两项备案都允许不填', () => {
    expect(footer.safeParse({ icp: '' }).success).toBe(true);
    expect(footer.safeParse({ icp: '京ICP备2026092999号-1' }).success).toBe(true);
  });

  it('公安备案编号必须是备案系统给的 32 位十六进制，首尾空白会被去掉', () => {
    expect(footer.safeParse({ icp: '', police: { code: POLICE_CODE, label: '' } }).success).toBe(true);
    expect(footer.safeParse({ icp: '', police: { code: `  ${POLICE_CODE}\n`, label: '' } }).success).toBe(true);
    // 少一位 / 多一位
    expect(footer.safeParse({ icp: '', police: { code: POLICE_CODE.slice(0, 31), label: '' } }).success).toBe(false);
    expect(footer.safeParse({ icp: '', police: { code: `${POLICE_CODE}0`, label: '' } }).success).toBe(false);
    // 展示号（京公网安备 … 号）不是 code，填错位置要报错而不是生成错误链接
    expect(footer.safeParse({ icp: '', police: { code: '京公网安备 11010502012345号', label: '' } }).success).toBe(false);
    expect(footer.safeParse({ icp: '', police: { code: '', label: '' } }).success).toBe(false);
  });

  it('公安备案展示文案允许留空（页脚显示默认文案），但字段本身不能缺', () => {
    expect(footer.safeParse({ icp: '', police: { code: POLICE_CODE, label: '  ' } }).success).toBe(true);
    expect(footer.safeParse({ icp: '', police: { code: POLICE_CODE } }).success).toBe(false);
  });
});
