import { useId, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { useI18n } from '../i18n/I18nProvider';
import styles from './ImageDropzone.module.css';

type ImageDropzoneProps = {
  title: string;
  hint: string;
  onPick?: (file: File) => void;
  onPickFiles?: (files: File[]) => void;
  multiple?: boolean;
  buttonLabel?: string;
  inputLabel?: string;
};

const ACCEPTED_IMAGE_TYPES = 'image/jpeg,image/png,image/webp';

function getFiles(fileList: FileList | null) {
  return Array.from(fileList ?? []);
}

export function ImageDropzone({ title, hint, onPick, onPickFiles, multiple = false, buttonLabel, inputLabel }: ImageDropzoneProps) {
  const { copy } = useI18n();
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const pickFile = (fileList: FileList | null) => {
    const files = getFiles(fileList);

    if (files.length === 0) {
      return;
    }

    if (multiple) {
      onPickFiles?.(files);
      return;
    }

    onPick?.(files[0]);
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    pickFile(event.currentTarget.files);
    event.currentTarget.value = '';
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
    setIsDragging(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setIsDragging(false);
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    pickFile(event.dataTransfer.files);
  };

  return (
    <div
      className={`${styles.dropzone} ${isDragging ? styles.dragging : ''}`}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      <input
        ref={inputRef}
        id={inputId}
        className={styles.input}
        type="file"
        aria-label={inputLabel ?? copy.dropzone.selectImageFile}
        tabIndex={-1}
        accept={ACCEPTED_IMAGE_TYPES}
        multiple={multiple}
        onChange={handleInputChange}
      />
      <div className={styles.copy}>
        <h2 className={styles.title}>{title}</h2>
        <p className={styles.hint}>{hint}</p>
      </div>
      <button className={styles.button} type="button" onClick={() => inputRef.current?.click()}>
        {buttonLabel ?? copy.dropzone.selectImage}
      </button>
    </div>
  );
}
