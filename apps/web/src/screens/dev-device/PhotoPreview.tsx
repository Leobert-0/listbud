import { useEffect, useState } from "react";

export function PhotoPreview({ photo }: { photo: Blob }) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    const objectUrl = URL.createObjectURL(photo);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [photo]);

  return url && <img src={url} alt="The last one taken or chosen" className="w-full rounded-lg" />;
}
