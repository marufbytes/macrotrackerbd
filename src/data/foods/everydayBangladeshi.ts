import { food } from './helper';

// Familiar ingredients and cooking styles create searchable Bangla, English and Banglish entries.
const bases = [
  ['Rice', 'ভাত', 'bhaat vat bhat chal', 'Rice & Grains', 205, 4, 45, 0.4],
  ['Khichuri', 'খিচুড়ি', 'khichuri khichuri khichdi', 'Rice & Grains', 230, 8, 38, 5],
  ['Biryani', 'বিরিয়ানি', 'biriyani biryani kacchi', 'Rice & Grains', 330, 14, 40, 12],
  ['Tehari', 'তেহারি', 'tehari tehari beef rice', 'Rice & Grains', 310, 12, 42, 9],
  ['Polao', 'পোলাও', 'polao pulao', 'Rice & Grains', 280, 5, 48, 7],
  ['Panta Bhaat', 'পান্তা ভাত', 'panta bhat panta bhaat fermented rice', 'Rice & Grains', 180, 3, 40, 0.5],
  ['Ruti', 'রুটি', 'ruti roti chapati', 'Breads & Rotis', 110, 3, 20, 2],
  ['Paratha', 'পরোটা', 'porota paratha porota', 'Breads & Rotis', 220, 5, 30, 9],
  ['Luchi', 'লুচি', 'luchi puri', 'Breads & Rotis', 180, 4, 25, 8],
  ['Chira', 'চিড়া', 'chira poha flattened rice', 'Rice & Grains', 150, 3, 33, 1],
  ['Muri', 'মুড়ি', 'muri moori puffed rice', 'Rice & Grains', 110, 2, 24, 0.5],
  ['Daal', 'ডাল', 'dal daal lentil', 'Daal & Curries', 150, 9, 24, 3],
  ['Alu Bhorta', 'আলু ভর্তা', 'alu aloo bhorta mashed potato', 'Bhorta & Vaji', 140, 3, 25, 4],
  ['Begun Bhorta', 'বেগুন ভর্তা', 'begun baingan eggplant bhorta', 'Bhorta & Vaji', 100, 2, 12, 5],
  ['Shutki Bhorta', 'শুঁটকি ভর্তা', 'shutki shutki bhorta dried fish', 'Bhorta & Vaji', 160, 18, 5, 8],
  ['Ilish', 'ইলিশ', 'ilish hilsa ilish mach', 'Fish', 260, 22, 2, 18],
  ['Rui', 'রুই', 'rui rohu rui mach', 'Fish', 190, 25, 2, 9],
  ['Katla', 'কাতলা', 'katla catla katla mach', 'Fish', 200, 24, 2, 10],
  ['Chingri', 'চিংড়ি', 'chingri shrimp prawn', 'Fish', 150, 24, 2, 4],
  ['Chicken', 'মুরগি', 'murgi chicken', 'Meat & Poultry', 220, 27, 3, 11],
  ['Beef', 'গরুর মাংস', 'goru gorur mangsho beef', 'Meat & Poultry', 280, 25, 2, 19],
  ['Dim', 'ডিম', 'dim egg anda', 'Meat & Poultry', 78, 6, 0.5, 5],
  ['Fuchka', 'ফুচকা', 'fuchka fuska pani puri', 'Street Food', 60, 2, 8, 2],
  ['Singara', 'সিঙ্গারা', 'singara samosa shingara', 'Street Food', 150, 3, 18, 7],
  ['Mango', 'আম', 'aam am mango', 'Fruits', 100, 1, 25, 0.5],
  ['Banana', 'কলা', 'kola kala banana', 'Fruits', 105, 1, 27, 0.3],
  ['Milk Tea', 'দুধ চা', 'dudh cha milk tea cha', 'Drinks', 70, 2, 10, 2],
  ['Mishti Doi', 'মিষ্টি দই', 'mishti doi sweet yogurt', 'Sweets & Pithas', 180, 5, 30, 5],
] as const;

const styles = [
  ['plain', 'সাদা', 'sada', 0],
  ['boiled', 'সেদ্ধ', 'seddho', 0],
  ['fried', 'ভাজা', 'bhaja vaja', 75],
  ['curry', 'ঝোল', 'jhol curry', 55],
  ['bhuna', 'ভুনা', 'bhuna', 90],
  ['roast', 'রোস্ট', 'roast', 80],
  ['grilled', 'গ্রিল', 'grill grilled', 35],
  ['masala', 'মসলা', 'moshla masala', 65],
] as const;

export const everydayBangladeshiFoods = bases.flatMap(([name, bangla, aliases, category, kcal, protein, carbs, fat], baseIndex) =>
  styles.map(([style, styleBn, styleAliases, extra], styleIndex) => {
    const isPlain = style === 'plain';
    const label = isPlain ? name : `${style[0].toUpperCase()}${style.slice(1)} ${name}`;
    const banglaName = isPlain ? bangla : `${bangla} ${styleBn}`;
    const id = `bd_${baseIndex}_${styleIndex}`;
    return {
      ...food(id, `${label} (${banglaName})`, category, '1 serving', 150, kcal + extra, protein, carbs, fat + Math.round(extra / 12)),
      aliases: [`${name} ${bangla}`, aliases, `${style} ${name}`, `${styleAliases} ${name}`, banglaName],
    };
  }),
);
