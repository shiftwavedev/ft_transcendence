export interface ComponentProps {
  [key: string]: string | number | boolean | object | ((e: Event) => void) | null | undefined;
}
