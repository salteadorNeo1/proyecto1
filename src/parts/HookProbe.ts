export const probe = (value: string) => ({ value: value.trim() });

export function getProbeLabel(value: number) {
  if (value < 0) {
    return "negative";
  }
  if (value === 0) {
    return "zero";
  }
  switch (value) {
    case 1:
      return "one";
    case 2:
    case 3:
      return "small";
    default:
      return "other";
  }
}
