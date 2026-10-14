import { food } from './helper';
import type { Food } from '../../types';

export const sweetsPithasAndBakery: Food[] = [
  // Sweets
  food('sp001', 'Roshogolla (রসগোল্লা)', 'Sweets', '1 piece (40g)', 40, 90, 1.5, 19, 1),
  food('sp002', 'Roshogolla Large (বড় রসগোল্লা)', 'Sweets', '1 piece (70g)', 70, 160, 2.5, 33, 2),
  food('sp003', 'Chomchom (চমচম)', 'Sweets', '1 piece (60g)', 60, 190, 4, 28, 7),
  food('sp004', 'Kalo Jam (কালো জাম)', 'Sweets', '1 piece (50g)', 50, 170, 3, 25, 7),
  food('sp005', 'Gulab Jamun (গোলাপ জামুন)', 'Sweets', '1 piece (45g)', 45, 150, 2.5, 22, 6),
  food('sp006', 'Sandesh (সন্দেশ)', 'Sweets', '1 piece (30g)', 30, 100, 3.5, 14, 3.5),
  food('sp007', 'Rasmalai (রসমালাই)', 'Sweets', '1 piece (80g)', 80, 170, 6, 20, 7),
  food('sp008', 'Kachagolla (কাঁচাগোল্লা)', 'Sweets', '1 piece (40g)', 40, 120, 4, 15, 5),
  food('sp009', 'Motichur Laddu (মতিচুর লাড্ডু)', 'Sweets', '1 piece (40g)', 40, 170, 2, 24, 7.5),
  food('sp010', 'Besan Laddu (বেসন লাড্ডু)', 'Sweets', '1 piece (40g)', 40, 190, 3.5, 22, 10),
  food('sp011', 'Barfi (বরফি)', 'Sweets', '1 piece (30g)', 30, 120, 3, 15, 5.5),
  food('sp012', 'Jilapi (জিলাপি)', 'Sweets', '1 piece (30g)', 30, 110, 1, 20, 3),
  // Curd
  food('sp013', 'Bogurar Mishti Doi (বগুড়ার মিষ্টি দই)', 'Curd', '1 cup (150g)', 150, 210, 6, 31, 7),
  food('sp014', 'Mishti Doi Small Pot (মিষ্টি দই ছোট)', 'Curd', '1 small pot (100g)', 100, 140, 4, 21, 4.5),
  food('sp015', 'Tok Doi (টক দই)', 'Curd', '1 cup (150g)', 150, 95, 5.5, 7, 5),
  // Desserts
  food('sp016', 'Dudh Shemai (দুধ সেমাই)', 'Desserts', '1 bowl (200g)', 200, 270, 7, 40, 9),
  food('sp017', 'Jorda Shemai (জর্দা সেমাই)', 'Desserts', '1 bowl (150g)', 150, 310, 4, 48, 11),
  food('sp018', 'Payesh (পায়েস)', 'Desserts', '1 bowl (200g)', 200, 290, 7, 44, 9),
  food('sp019', 'Firni (ফিরনি)', 'Desserts', '1 bowl (150g)', 150, 230, 6, 34, 8),
  food('sp020', 'Shahi Tukra (শাহী টুকরা)', 'Desserts', '1 piece (100g)', 100, 330, 6, 38, 17),
  // Winter pithas
  food('sp021', 'Vapa Pitha (ভাপা পিঠা)', 'Pitha', '1 piece (60g)', 60, 130, 1.5, 28, 1.5),
  food('sp022', 'Vapa Pitha with Khejur Gur (খেজুর গুড়ের ভাপা পিঠা)', 'Pitha', '1 piece (70g)', 70, 160, 1.5, 35, 1.5),
  food('sp023', 'Chitoi Pitha (চিতই পিঠা)', 'Pitha', '1 piece (40g)', 40, 70, 1.3, 15, 0.5),
  food('sp024', 'Patishapta (পাটিসাপটা)', 'Pitha', '1 piece (60g)', 60, 150, 3, 24, 5),
  food('sp025', 'Dudh Puli (দুধ পুলি)', 'Pitha', '1 piece (100g)', 100, 190, 4, 31, 5.5),
  food('sp026', 'Teler Pitha (তেলের পিঠা)', 'Pitha', '1 piece (50g)', 50, 170, 2, 24, 7.5),
  food('sp027', 'Nakshi Pitha (নকশি পিঠা)', 'Pitha', '1 piece (50g)', 50, 190, 2, 28, 8),
  food('sp028', 'Pakon Pitha (পাকন পিঠা)', 'Pitha', '1 piece (50g)', 50, 180, 2, 27, 7),
  // Bakery
  food('sp029', 'Chicken Patty (চিকেন প্যাটিস)', 'Bakery', '1 piece (90g)', 90, 260, 8, 22, 15),
  food('sp030', 'Beef Patty (বিফ প্যাটিস)', 'Bakery', '1 piece (90g)', 90, 280, 9, 22, 17),
  food('sp031', 'Egg Patty (ডিম প্যাটিস)', 'Bakery', '1 piece (90g)', 90, 250, 7, 22, 15),
  food('sp032', 'Cream Roll (ক্রিম রোল)', 'Bakery', '1 piece (60g)', 60, 230, 3, 26, 12),
  food('sp033', 'Pound Cake Slice (পাউন্ড কেক)', 'Bakery', '1 slice (50g)', 50, 190, 3, 25, 9),
  food('sp034', 'Plain Biscuit (সাধারণ বিস্কুট)', 'Bakery', '3 pieces (25g)', 25, 115, 2, 18, 4),
  food('sp035', 'Cream Biscuit (ক্রিম বিস্কুট)', 'Bakery', '2 pieces (25g)', 25, 125, 1.5, 17, 5.5),
  food('sp036', 'Digestive Biscuit (ডাইজেস্টিভ বিস্কুট)', 'Bakery', '2 pieces (30g)', 30, 140, 2, 20, 5.5),
  food('sp037', 'Nonta Biscuit (নোনতা বিস্কুট)', 'Bakery', '4 pieces (25g)', 25, 120, 2, 16, 5),
  food('sp038', 'Dry Cake Rusk (ড্রাই কেক)', 'Bakery', '2 pieces (30g)', 30, 125, 2.5, 22, 3),
];

