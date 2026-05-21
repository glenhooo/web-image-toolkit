import { getConservativeCanvasLimit } from '../canvasLimits';

describe('getConservativeCanvasLimit', () => {
  it('returns iOS-conservative limits for iPhone user agents', () => {
    expect(getConservativeCanvasLimit('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)')).toEqual({
      maxCanvasSide: 4096,
      maxCanvasArea: 4096 * 4096
    });
  });

  it('returns iOS-conservative limits for iPad user agents', () => {
    expect(getConservativeCanvasLimit('Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)')).toEqual({
      maxCanvasSide: 4096,
      maxCanvasArea: 4096 * 4096
    });
  });

  it('returns iOS-conservative limits for desktop-class iPadOS Safari user agents', () => {
    expect(
      getConservativeCanvasLimit(
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
      )
    ).toEqual({
      maxCanvasSide: 4096,
      maxCanvasArea: 4096 * 4096
    });
  });

  it('returns iOS-conservative limits for iPod user agents', () => {
    expect(getConservativeCanvasLimit('Mozilla/5.0 (iPod touch; CPU iPhone OS 15_0 like Mac OS X)')).toEqual({
      maxCanvasSide: 4096,
      maxCanvasArea: 4096 * 4096
    });
  });

  it('returns broader limits for non-iOS user agents', () => {
    expect(getConservativeCanvasLimit('Mozilla/5.0 (Windows NT 10.0; Win64; x64)')).toEqual({
      maxCanvasSide: 8192,
      maxCanvasArea: 8192 * 8192
    });
  });

  it('returns broader limits when no navigator-backed user agent is available', () => {
    expect(getConservativeCanvasLimit(undefined, undefined)).toEqual({
      maxCanvasSide: 8192,
      maxCanvasArea: 8192 * 8192
    });
  });
});
