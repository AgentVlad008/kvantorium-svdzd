// Настройки SVGO для иллюстраций: числа до 2 знаков, стили в атрибуты,
// у id приставка с именем файла — чтобы обрезки (clip-path) разных картинок
// не путались, если несколько SVG вставлены на одну страницу.
export default {
  multipass: true,
  floatPrecision: 2,
  plugins: [
    'preset-default',
    'convertStyleToAttrs',
    {
      name: 'prefixIds',
      params: {
        prefix: (_, info) => 'kv-' + (info?.path ?? '').split('/').pop().replace(/\.svg$/, ''),
      },
    },
  ],
};
