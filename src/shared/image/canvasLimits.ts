const IOS_USER_AGENT_PATTERN = /iP(?:hone|ad|od)|Macintosh.+Mobile\//i;

const IOS_CONSERVATIVE_LIMITS = {
  maxCanvasSide: 4096,
  maxCanvasArea: 4096 * 4096
} as const;

const BROADER_LIMITS = {
  maxCanvasSide: 8192,
  maxCanvasArea: 8192 * 8192
} as const;

export function getConservativeCanvasLimit(
  userAgent?: string,
  navigatorLike: Pick<Navigator, 'userAgent'> | undefined =
    typeof navigator !== 'undefined' ? navigator : undefined
) {
  const resolvedUserAgent = userAgent ?? navigatorLike?.userAgent ?? '';

  if (IOS_USER_AGENT_PATTERN.test(resolvedUserAgent)) {
    return IOS_CONSERVATIVE_LIMITS;
  }

  return BROADER_LIMITS;
}
