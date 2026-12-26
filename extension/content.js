// Turns text inputs described as "[multi: a, b, c] Label" into checkboxes in
// GitHub's "Run workflow" form. The original input stays in the form and
// receives the ticked options as "a,b", so GitHub sees an ordinary string.
(() => {
  const INPUTS = 'input[type="text"][name^="inputs["], input:not([type])[name^="inputs["]';
  const MARKER = /\[multi:([^\]]*)\]/i;

  const parseList = (text) => [...new Set(text.split(',').map((item) => item.trim()).filter(Boolean))];

  // GitHub's form is a React app, which only notices values set through the native setter.
  const setNativeValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  function setValue(input, value) {
    setNativeValue.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function element(tag, props = {}, ...children) {
    const el = Object.assign(document.createElement(tag), props);
    el.append(...children);
    return el;
  }

  function enhance(input) {
    if (input.dataset.multiDispatch) return;
    const label = input.labels?.[0];
    const marker = label?.textContent.match(MARKER);
    if (!marker) return;
    const options = parseList(marker[1]);
    if (!options.length) return;

    const initial = parseList(input.value);
    // Leave the text box alone if its default would be lost by showing checkboxes.
    if (initial.some((item) => !options.includes(item))) return;
    input.dataset.multiDispatch = 'on';

    const required = input.required || input.getAttribute('aria-required') === 'true';
    const boxes = options.map((option) =>
      element('input', { type: 'checkbox', value: option, checked: initial.includes(option) }),
    );
    const count = element('span', { className: 'multi-dispatch-count' });
    count.setAttribute('role', 'status');
    const toggle = element('button', { type: 'button', className: 'multi-dispatch-toggle' });

    function update() {
      const ticked = boxes.filter((box) => box.checked);
      setValue(input, ticked.map((box) => box.value).join(','));
      count.textContent = `${ticked.length} of ${boxes.length} selected`;
      toggle.textContent = ticked.length === boxes.length ? 'Clear all' : 'Select all';
      boxes[0].setCustomValidity(required && !ticked.length ? 'Select at least one option.' : '');
    }

    toggle.addEventListener('click', () => {
      const checked = boxes.some((box) => !box.checked);
      for (const box of boxes) box.checked = checked;
      update();
    });

    const title = label.textContent.replace(MARKER, '').replace(/\s+/g, ' ').trim() || input.name.slice(7, -1);
    const list = element(
      'div',
      { className: 'multi-dispatch-options' },
      ...boxes.map((box, i) => element('label', {}, box, options[i])),
    );
    const group = element(
      'fieldset',
      { className: 'multi-dispatch' },
      element('legend', {}, title),
      list,
      element('div', { className: 'multi-dispatch-footer' }, count, toggle),
    );
    // The checkboxes have no name, so only the original input is submitted.
    list.addEventListener('change', update);

    // GitHub draws the text box border on a wrapper around the input.
    const field = input.closest('.TextInput-wrapper, [data-component="TextInput"]:not(input)') ?? input;
    field.after(group);
    field.dataset.multiDispatchHidden = '';
    label.dataset.multiDispatchHidden = '';
    input.required = false;
    update();
  }

  const scan = () => document.querySelectorAll(INPUTS).forEach(enhance);
  let queued = false;
  new MutationObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      scan();
    });
  }).observe(document.documentElement, { childList: true, subtree: true });
  scan();
})();
