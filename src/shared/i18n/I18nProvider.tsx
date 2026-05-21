import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type Locale = "en" | "zh";

type SourceExportArgs = {
  sourceWidth: number;
  sourceHeight: number;
  resolution: string;
};

type SourcePreviewArgs = {
  sourceWidth: number;
  sourceHeight: number;
  previewWidth: number;
  previewHeight: number;
};

type ActiveInstructionArgs = {
  mode: string;
  effect: string;
  resolution: string;
};

type WatermarkPositionMessages = {
  "top-left": string;
  "top-right": string;
  center: string;
  "bottom-left": string;
  "bottom-right": string;
};

type StitchCountArgs = {
  count: number;
};

type StitchOutputArgs = {
  count: number;
  direction: string;
  resolution: string;
};

type StitchPreviewAltArgs = {
  index: number;
  name: string;
};

type StitchCropLineArgs = {
  edge: string;
  name: string;
};

export type LocaleMessages = {
  htmlLang: string;
  app: {
    brand: string;
    languageSwitchLabel: string;
    languageSwitchText: string;
  };
  common: {
    home: string;
    preview: string;
    previewing: string;
    export: string;
    noImageLoaded: string;
    openingImage: string;
    undo: string;
    redo: string;
    reset: string;
    editorActions: string;
    loadingTool: string;
  };
  formats: {
    original: string;
    png: string;
    webp: string;
  };
  dropzone: {
    selectImage: string;
    selectImageFile: string;
  };
  exportSheet: {
    eyebrow: string;
    title: string;
    format: string;
    resolution: string;
    quality: string;
    cancel: string;
    download: string;
  };
  previewDialog: {
    eyebrow: string;
    title: string;
    resolution: string;
    close: string;
    alt: string;
  };
  errors: {
    unsupportedImage: string;
    unableOpenImage: string;
    unableExportCrop: string;
    unableExportRedact: string;
    unableExportWatermark: string;
    unableExportStitch: string;
    unablePreviewImage: string;
  };
  home: {
    eyebrow: string;
    title: string;
    lead: string;
    primaryToolsAria: string;
    cropTitle: string;
    cropCopy: string;
    redactTitle: string;
    redactCopy: string;
    watermarkTitle: string;
    watermarkCopy: string;
    stitchTitle: string;
    stitchCopy: string;
    trustSignalsAria: string;
    localOnly: string;
    highQualityExport: string;
    mobileFriendly: string;
  };
  notFound: {
    title: string;
    copy: string;
    returnHome: string;
  };
  crop: {
    title: string;
    dropzoneTitle: string;
    dropzoneHint: string;
    editorAria: string;
    actionsAria: string;
    metaEyebrow: string;
    metaSourceExport: (args: SourceExportArgs) => string;
    rotate: string;
    flipHorizontal: string;
    flipVertical: string;
    aspect: {
      free: string;
    };
    freeCropDimensionsAria: string;
    freeWidth: string;
    freeHeight: string;
    freeWidthAria: string;
    freeHeightAria: string;
    resizeCropHandleAria: string;
    exportHint: string;
  };
  redact: {
    title: string;
    dropzoneTitle: string;
    dropzoneHint: string;
    editorAria: string;
    canvasAria: string;
    actionsAria: string;
    metaEyebrow: string;
    metaSourcePreview: (args: SourcePreviewArgs) => string;
    metaActiveInstruction: (args: ActiveInstructionArgs) => string;
    modeGroupAria: string;
    modeLabel: string;
    effectGroupAria: string;
    effectLabel: string;
    historyAria: string;
    modes: {
      rectangle: string;
      brush: string;
    };
    effects: {
      blur: string;
      mosaic: string;
    };
    exportHint: string;
  };
  watermark: {
    title: string;
    dropzoneTitle: string;
    dropzoneHint: string;
    editorAria: string;
    previewAlt: string;
    settingsAria: string;
    metaEyebrow: string;
    metaSourcePreview: (args: SourcePreviewArgs) => string;
    textLabel: string;
    positionGroupAria: string;
    positionLabel: string;
    positions: WatermarkPositionMessages;
    xPosition: string;
    yPosition: string;
    repeatLabel: string;
    spacingX: string;
    spacingY: string;
    angle: string;
    fontSize: string;
    opacity: string;
    color: string;
    resetSettings: string;
    exportHint: string;
  };
  stitch: {
    title: string;
    dropzoneTitle: string;
    dropzoneHint: string;
    editorAria: string;
    actionsAria: string;
    addImages: string;
    addImagesFile: string;
    removeImage: string;
    clearAll: string;
    resetCrop: string;
    metaEyebrow: string;
    metaTitle: (args: StitchCountArgs) => string;
    metaOutput: (args: StitchOutputArgs) => string;
    directions: {
      vertical: string;
      horizontal: string;
    };
    directionGroupAria: string;
    cropControlsAria: string;
    previewAlt: (args: StitchPreviewAltArgs) => string;
    crop: {
      top: string;
      bottom: string;
      left: string;
      right: string;
    };
    cropLineAria: (args: StitchCropLineArgs) => string;
    exportHint: string;
  };
};

const LOCALE_STORAGE_KEY = "web-image-toolkit:locale";
const DEFAULT_LOCALE: Locale = "zh";

export const messages: Record<Locale, LocaleMessages> = {
  en: {
    htmlLang: "en",
    app: {
      brand: "Local Image Toolkit",
      languageSwitchLabel: "Switch language to Chinese",
      languageSwitchText: "中文",
    },
    common: {
      home: "Home",
      preview: "Preview",
      previewing: "Previewing...",
      export: "Export",
      noImageLoaded: "No image loaded",
      openingImage: "Opening image...",
      undo: "Undo",
      redo: "Redo",
      reset: "Reset",
      editorActions: "Editor actions",
      loadingTool: "Loading tool",
    },
    formats: {
      original: "Original format",
      png: "PNG",
      webp: "WebP",
    },
    dropzone: {
      selectImage: "Select image",
      selectImageFile: "Select image file",
    },
    exportSheet: {
      eyebrow: "Export",
      title: "Download image",
      format: "Format",
      resolution: "Resolution",
      quality: "Quality",
      cancel: "Cancel",
      download: "Download",
    },
    previewDialog: {
      eyebrow: "Preview",
      title: "Image preview",
      resolution: "Resolution",
      close: "Close",
      alt: "Rendered preview",
    },
    errors: {
      unsupportedImage:
        "This browser cannot decode that image format reliably.",
      unableOpenImage: "Unable to open that image.",
      unableExportCrop: "Unable to export this crop.",
      unableExportRedact: "Unable to export this redacted image.",
      unableExportWatermark: "Unable to export this watermarked image.",
      unableExportStitch: "Unable to export this stitched image.",
      unablePreviewImage: "Unable to generate this preview.",
    },
    home: {
      eyebrow: "Pure front-end editing",
      title: "Local Image Toolkit",
      lead: "Crop and redact images locally with original-pixel export.",
      primaryToolsAria: "Primary tools",
      cropTitle: "Crop Image",
      cropCopy: "Free crop, aspect presets, rotate, and flip.",
      redactTitle: "Redact Image",
      redactCopy: "Blur or mosaic using rectangles and brush strokes.",
      watermarkTitle: "Text Watermark",
      watermarkCopy:
        "Add text watermarks with position, repeat, spacing, and angle controls.",
      stitchTitle: "Stitch Images",
      stitchCopy:
        "Join images in order, vertically or horizontally, with edge crop controls.",
      trustSignalsAria: "Trust signals",
      localOnly: "Local only",
      highQualityExport: "High-quality export",
      mobileFriendly: "Mobile-friendly",
    },
    notFound: {
      title: "Not found",
      copy: "The requested route does not exist in this local toolkit.",
      returnHome: "Return home",
    },
    crop: {
      title: "Crop image",
      dropzoneTitle: "Drop an image to crop",
      dropzoneHint:
        "JPEG, PNG, and WebP stay local in your browser. Exports are rendered from the original pixels.",
      editorAria: "Crop editor",
      actionsAria: "Crop actions",
      metaEyebrow: "Original-pixel crop",
      metaSourceExport: ({ sourceWidth, sourceHeight, resolution }) =>
        `Source ${sourceWidth} x ${sourceHeight} px. Export ${resolution}.`,
      rotate: "Rotate",
      flipHorizontal: "Flip horizontal",
      flipVertical: "Flip vertical",
      aspect: {
        free: "Free",
      },
      freeCropDimensionsAria: "Free crop dimensions",
      freeWidth: "Free width",
      freeHeight: "Free height",
      freeWidthAria: "Free crop width",
      freeHeightAria: "Free crop height",
      resizeCropHandleAria: "Resize crop area",
      exportHint:
        "Choose a professional crop export. Original keeps the source format when this browser can encode it.",
    },
    redact: {
      title: "Redact image",
      dropzoneTitle: "Drop an image to redact",
      dropzoneHint:
        "Blur or mosaic sensitive regions locally. The preview is separate from final original-pixel export.",
      editorAria: "Redact editor",
      canvasAria: "Redact canvas",
      actionsAria: "Redact actions",
      metaEyebrow: "Local redact preview",
      metaSourcePreview: ({
        sourceWidth,
        sourceHeight,
        previewWidth,
        previewHeight,
      }) =>
        `Source ${sourceWidth} x ${sourceHeight} px. Preview ${previewWidth} x ${previewHeight} px.`,
      metaActiveInstruction: ({ mode, effect, resolution }) =>
        `Active instruction: ${mode}, ${effect}. Export target ${resolution}.`,
      modeGroupAria: "Redact mode",
      modeLabel: "Mode",
      effectGroupAria: "Redact effect",
      effectLabel: "Effect",
      historyAria: "Redact history",
      modes: {
        rectangle: "Rectangle",
        brush: "Brush",
      },
      effects: {
        blur: "Blur",
        mosaic: "Mosaic",
      },
      exportHint:
        "Export replays blur and mosaic instructions against the original image pixels.",
    },
    watermark: {
      title: "Text watermark",
      dropzoneTitle: "Drop an image to watermark",
      dropzoneHint:
        "Add a text watermark locally. The preview scales for editing, and export renders against the original pixels.",
      editorAria: "Watermark editor",
      previewAlt: "Watermark preview",
      settingsAria: "Watermark settings",
      metaEyebrow: "Text watermark",
      metaSourcePreview: ({
        sourceWidth,
        sourceHeight,
        previewWidth,
        previewHeight,
      }) =>
        `Source ${sourceWidth} x ${sourceHeight} px. Preview ${previewWidth} x ${previewHeight} px.`,
      textLabel: "Watermark text",
      positionGroupAria: "Watermark position presets",
      positionLabel: "Position",
      positions: {
        "top-left": "Top left",
        "top-right": "Top right",
        center: "Center",
        "bottom-left": "Bottom left",
        "bottom-right": "Bottom right",
      },
      xPosition: "X position",
      yPosition: "Y position",
      repeatLabel: "Repeat watermark",
      spacingX: "Horizontal spacing",
      spacingY: "Vertical spacing",
      angle: "Angle",
      fontSize: "Font size",
      opacity: "Opacity",
      color: "Color",
      resetSettings: "Reset settings",
      exportHint:
        "Export draws the text watermark on the original image pixels with the current position, repeat, spacing, and angle settings.",
    },
    stitch: {
      title: "Stitch images",
      dropzoneTitle: "Add images to stitch",
      dropzoneHint:
        "Select one or more JPEG, PNG, or WebP images. The order you add them is the order used for export.",
      editorAria: "Image stitch editor",
      actionsAria: "Stitch actions",
      addImages: "Add images",
      addImagesFile: "Add image files",
      removeImage: "Remove",
      clearAll: "Clear all",
      resetCrop: "Reset crop",
      metaEyebrow: "Ordered stitch",
      metaTitle: ({ count }) => `${count} image${count === 1 ? "" : "s"}`,
      metaOutput: ({ count, direction, resolution }) =>
        `${count} image${count === 1 ? "" : "s"} stitched ${direction.toLowerCase()}. Export ${resolution}.`,
      directions: {
        vertical: "Vertical",
        horizontal: "Horizontal",
      },
      directionGroupAria: "Stitch direction",
      cropControlsAria: "Crop controls",
      previewAlt: ({ index, name }) => `Image ${index}: ${name}`,
      crop: {
        top: "Top crop",
        bottom: "Bottom crop",
        left: "Left crop",
        right: "Right crop",
      },
      cropLineAria: ({ edge, name }) =>
        `Drag ${edge.toLowerCase()} line for ${name}`,
      exportHint:
        "Export uses the add order, applies the active edge crops, and centers images when their cropped sizes differ. Original uses the first image format when supported.",
    },
  },
  zh: {
    htmlLang: "zh-CN",
    app: {
      languageSwitchLabel: "切换语言为英文",
      languageSwitchText: "English",
    },
    common: {
      home: "首页",
      preview: "预览",
      previewing: "预览中...",
      export: "导出",
      noImageLoaded: "未加载图片",
      openingImage: "正在打开图片...",
      undo: "撤销",
      redo: "重做",
      reset: "重置",
      editorActions: "编辑操作",
      loadingTool: "正在加载工具",
    },
    formats: {
      original: "原始格式",
      png: "PNG",
      webp: "WebP",
    },
    dropzone: {
      selectImage: "选择图片",
      selectImageFile: "选择图片文件",
    },
    exportSheet: {
      eyebrow: "导出",
      title: "下载图片",
      format: "格式",
      resolution: "分辨率",
      quality: "质量",
      cancel: "取消",
      download: "下载",
    },
    previewDialog: {
      eyebrow: "预览",
      title: "图片预览",
      resolution: "分辨率",
      close: "关闭",
      alt: "渲染预览图",
    },
    errors: {
      unsupportedImage: "当前浏览器无法可靠解码该图片格式。",
      unableOpenImage: "无法打开这张图片。",
      unableExportCrop: "无法导出这次裁剪。",
      unableExportRedact: "无法导出这张遮盖后的图片。",
      unableExportWatermark: "无法导出这张添加水印后的图片。",
      unableExportStitch: "无法导出这张拼接后的图片。",
      unablePreviewImage: "无法生成这张预览图。",
    },
    home: {
      title: "本地图像工具箱",
      lead: "在浏览器本地裁剪和遮盖图片，并从原始像素导出。",
      primaryToolsAria: "主要工具",
      cropTitle: "裁剪图片",
      cropCopy: "自由裁剪、比例预设、旋转和翻转。",
      redactTitle: "图片打码",
      redactCopy: "用矩形或画笔进行模糊、马赛克处理。",
      watermarkTitle: "文字水印",
      watermarkCopy: "添加文字水印，并调整位置、重复、间距和角度。",
      stitchTitle: "图片拼接",
      stitchCopy: "按添加顺序横向或纵向拼接，并裁剪边缘。",
      trustSignalsAria: "信任提示",
      localOnly: "仅在本地处理",
      highQualityExport: "高质量导出",
      mobileFriendly: "适配移动端",
    },
    notFound: {
      title: "未找到页面",
      copy: "请求的路由不存在于这个本地工具箱中。",
      returnHome: "返回首页",
    },
    crop: {
      title: "裁剪图片",
      dropzoneTitle: "拖入图片开始裁剪",
      dropzoneHint:
        "JPEG、PNG 和 WebP 会留在浏览器本地处理。导出会从原始像素重新渲染。",
      editorAria: "裁剪编辑器",
      actionsAria: "裁剪操作",
      metaEyebrow: "原始像素裁剪",
      metaSourceExport: ({ sourceWidth, sourceHeight, resolution }) =>
        `源图 ${sourceWidth} x ${sourceHeight} px。导出 ${resolution}。`,
      rotate: "旋转",
      flipHorizontal: "水平翻转",
      flipVertical: "垂直翻转",
      aspect: {
        free: "自由",
      },
      freeCropDimensionsAria: "自由裁剪尺寸",
      freeWidth: "自由宽度",
      freeHeight: "自由高度",
      freeWidthAria: "自由裁剪宽度",
      freeHeightAria: "自由裁剪高度",
      resizeCropHandleAria: "调整裁剪区域大小",
      exportHint:
        "选择适合专业使用的裁剪导出。原始格式会在浏览器支持时保留源文件格式。",
    },
    redact: {
      title: "图片打码",
      dropzoneTitle: "拖入图片开始处理",
      dropzoneHint:
        "在本地对敏感区域进行模糊或马赛克处理。预览与最终原始像素导出相互独立。",
      editorAria: "遮盖编辑器",
      canvasAria: "遮盖画布",
      actionsAria: "打码操作",
      metaEyebrow: "本地打码预览",
      metaSourcePreview: ({
        sourceWidth,
        sourceHeight,
        previewWidth,
        previewHeight,
      }) =>
        `源图 ${sourceWidth} x ${sourceHeight} px。预览 ${previewWidth} x ${previewHeight} px。`,
      metaActiveInstruction: ({ mode, effect, resolution }) =>
        `当前指令：${mode}，${effect}。导出目标 ${resolution}。`,
      modeGroupAria: "遮盖模式",
      modeLabel: "模式",
      effectGroupAria: "遮盖效果",
      effectLabel: "效果",
      historyAria: "遮盖历史",
      modes: {
        rectangle: "矩形",
        brush: "画笔",
      },
      effects: {
        blur: "模糊",
        mosaic: "马赛克",
      },
      exportHint: "导出会把模糊和马赛克指令重新应用到原始图片像素上。",
    },
    watermark: {
      title: "文字水印",
      dropzoneTitle: "拖入图片添加文字水印",
      dropzoneHint:
        "在本地添加文字水印。预览会按比例缩放，导出会应用到原始图片像素。",
      editorAria: "文字水印编辑器",
      previewAlt: "文字水印预览",
      settingsAria: "文字水印设置",
      metaEyebrow: "文字水印",
      metaSourcePreview: ({
        sourceWidth,
        sourceHeight,
        previewWidth,
        previewHeight,
      }) =>
        `源图 ${sourceWidth} x ${sourceHeight} px。预览 ${previewWidth} x ${previewHeight} px。`,
      textLabel: "水印文字",
      positionGroupAria: "水印位置预设",
      positionLabel: "位置",
      positions: {
        "top-left": "左上",
        "top-right": "右上",
        center: "居中",
        "bottom-left": "左下",
        "bottom-right": "右下",
      },
      xPosition: "水平位置",
      yPosition: "垂直位置",
      repeatLabel: "重复水印",
      spacingX: "水平间距",
      spacingY: "垂直间距",
      angle: "角度",
      fontSize: "字号",
      opacity: "透明度",
      color: "颜色",
      resetSettings: "重置设置",
      exportHint:
        "导出会按当前文字、位置、重复、间距和角度设置，把水印绘制到原始图片像素上。",
    },
    stitch: {
      title: "图片拼接",
      dropzoneTitle: "添加图片开始拼接",
      dropzoneHint:
        "可一次选择多张 JPEG、PNG 或 WebP。添加顺序就是导出拼接顺序。",
      editorAria: "图片拼接编辑器",
      actionsAria: "拼接操作",
      addImages: "添加图片",
      addImagesFile: "添加图片文件",
      removeImage: "移除",
      clearAll: "清空",
      resetCrop: "重置裁剪",
      metaEyebrow: "顺序拼接",
      metaTitle: ({ count }) => `${count} 张图片`,
      metaOutput: ({ count, direction, resolution }) =>
        `${count} 张图片${direction}拼接。导出 ${resolution}。`,
      directions: {
        vertical: "纵向",
        horizontal: "横向",
      },
      directionGroupAria: "拼接方向",
      cropControlsAria: "裁剪控制",
      previewAlt: ({ index, name }) => `第 ${index} 张图片：${name}`,
      crop: {
        top: "顶部裁剪",
        bottom: "底部裁剪",
        left: "左侧裁剪",
        right: "右侧裁剪",
      },
      cropLineAria: ({ edge, name }) => `拖动 ${name} 的${edge}线`,
      exportHint:
        "导出会按添加顺序应用当前边缘裁剪，并在裁剪后尺寸不同时居中对齐。原始格式会在支持时使用第一张图片的格式。",
    },
  },
};

type I18nContextValue = {
  locale: Locale;
  copy: LocaleMessages;
  setLocale: (locale: Locale) => void;
  toggleLocale: () => void;
};

const defaultI18nValue: I18nContextValue = {
  locale: DEFAULT_LOCALE,
  copy: messages[DEFAULT_LOCALE],
  setLocale: () => undefined,
  toggleLocale: () => undefined,
};

const I18nContext = createContext<I18nContextValue>(defaultI18nValue);

function isLocale(value: string | null): value is Locale {
  return value === "en" || value === "zh";
}

function readInitialLocale() {
  if (typeof window === "undefined") {
    return DEFAULT_LOCALE;
  }

  try {
    const storedLocale = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    return isLocale(storedLocale) ? storedLocale : DEFAULT_LOCALE;
  } catch {
    return DEFAULT_LOCALE;
  }
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setCurrentLocale] = useState<Locale>(readInitialLocale);

  const setLocale = useCallback((nextLocale: Locale) => {
    setCurrentLocale(nextLocale);
  }, []);

  const toggleLocale = useCallback(() => {
    setCurrentLocale((currentLocale) => (currentLocale === "en" ? "zh" : "en"));
  }, []);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = messages[locale].htmlLang;
    }

    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
    } catch {
      // Storage can be unavailable in private browsing or tests.
    }
  }, [locale]);

  const value = useMemo(
    () => ({
      locale,
      copy: messages[locale],
      setLocale,
      toggleLocale,
    }),
    [locale, setLocale, toggleLocale],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  return useContext(I18nContext);
}
