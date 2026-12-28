export function showButtonState(
  button: HTMLButtonElement,
  label: string,
  icon: string
) {
  button.setAttribute('aria-label', label);
  button.title = label;
  for (const element of button.querySelectorAll<SVGElement>('[data-icon]')) {
    element.toggleAttribute('hidden', element.dataset.icon !== icon);
  }
}
