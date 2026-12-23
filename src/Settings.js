import { FILTERS } from './NightFilter';
import { Choice, Sheet } from './ui';

export default function Settings({ t, prefs, onChange, onClose }) {
  const set = (key) => (value) => onChange({ [key]: value });
  const row = (label, key, options) => <Choice t={t} label={label} value={prefs[key]} options={options} onChange={set(key)} />;
  return (
    <Sheet t={t} prefs={prefs} title="Görünüm" onClose={onClose}>
      {row('Tema', 'theme', [['light', 'Aydınlık'], ['sepia', 'Sepya'], ['dark', 'Karanlık']])}
      {row('Parlaklık', 'dim', [[0, '%100'], [0.2, '%80'], [0.4, '%60'], [0.6, '%40']])}
      {row('Göz filtresi', 'filter', FILTERS.map(([name], i) => [i, name]))}
      {row('Yazı tipi', 'font', [['sans', 'Düz'], ['serif', 'Kitap'], ['mono', 'Daktilo']])}
      {row('Yazı boyutu', 'size', [[16, '16'], [19, '19'], [22, '22'], [25, '25'], [28, '28']])}
      {row('Satır aralığı', 'line', [[1.4, 'Sık'], [1.65, 'Normal'], [1.95, 'Geniş']])}
      {row('Kenar boşluğu', 'margin', [[12, 'Dar'], [20, 'Normal'], [32, 'Geniş']])}
      {row('Hizalama', 'align', [['left', 'Sola'], ['justify', 'İki yana']])}
      {row('Okuma biçimi', 'mode', [['page', 'Yana sayfa çevir'], ['scroll', 'Dikey kaydır']])}
    </Sheet>
  );
}
