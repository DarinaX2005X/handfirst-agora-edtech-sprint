type Found = { at: string; node: Record<string, unknown> };

/** Every { en, vi } inside a piece of content, with the way to it. For tests. */
export function texts(value: unknown, at = ""): Found[] {
  if (Array.isArray(value)) return value.flatMap((v, i) => texts(v, `${at}[${i}]`));
  if (!value || typeof value !== "object") return [];
  const node = value as Record<string, unknown>;
  const here = "en" in node || "vi" in node ? [{ at, node }] : [];
  return here.concat(Object.entries(node).flatMap(([k, v]) => texts(v, `${at}.${k}`)));
}

export const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

export const MARKS = /[ăâđêôơưàảãáạằẳẵắặầẩẫấậèẻẽéẹềểễếệìỉĩíịòỏõóọồổỗốộờởỡớợùủũúụừửữứựỳỷỹýỵ]/i;
