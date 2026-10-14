import { food } from './helper';
import type { Food } from '../../types';

export const packagedAndBranded: Food[] = [
  // Milk and dairy
  food('pb001', 'Aarong Liquid Milk (আড়ং তরল দুধ)', 'Dairy', '1 cup (250ml)', 250, 160, 8, 12, 8),
  food('pb002', 'Pran Milk (প্রাণ দুধ)', 'Dairy', '1 cup (250ml)', 250, 160, 8, 12, 8),
  food('pb003', 'Pran UHT Milk (প্রাণ ইউএইচটি দুধ)', 'Dairy', '1 pack (200ml)', 200, 130, 6.5, 10, 6.5),
  food('pb004', 'Chocolate Flavored Milk (চকোলেট ফ্লেভার্ড মিল্ক)', 'Dairy', '1 pack (200ml)', 200, 160, 6, 24, 4),
  food('pb005', 'Strawberry Flavored Milk (স্ট্রবেরি ফ্লেভার্ড মিল্ক)', 'Dairy', '1 pack (200ml)', 200, 150, 6, 22, 4),
  // Biscuits
  food('pb006', 'Olympic Energy Plus Biscuit (অলিম্পিক এনার্জি প্লাস)', 'Biscuits', '3 pieces (30g)', 30, 135, 2.5, 21, 4.5),
  food('pb007', 'Lexus Biscuit (লেক্সাস বিস্কুট)', 'Biscuits', '3 pieces (30g)', 30, 140, 2, 20, 5.5),
  food('pb008', 'Lexus Cream Sandwich Biscuit (লেক্সাস ক্রিম)', 'Biscuits', '2 pieces (28g)', 28, 135, 1.5, 18, 6),
  food('pb009', 'Tip Biscuit (টিপ বিস্কুট)', 'Biscuits', '3 pieces (30g)', 30, 140, 2, 21, 5),
  food('pb010', 'Toast Biscuit (টোস্ট বিস্কুট)', 'Biscuits', '3 pieces (30g)', 30, 130, 2.5, 21, 4),
  // Noodles
  food('pb011', 'Maggi Masala Noodles (ম্যাগি মশলা নুডলস)', 'Noodles', '1 pack cooked (70g dry)', 70, 310, 7, 44, 12),
  food('pb012', 'Cocola Noodles (কোকোলা নুডলস)', 'Noodles', '1 pack cooked (75g dry)', 75, 335, 7, 47, 13),
  food('pb013', 'Mr. Noodles (মিস্টার নুডলস)', 'Noodles', '1 pack cooked (70g dry)', 70, 315, 7, 44, 12),
  // Snacks
  food('pb014', 'Bombay Sweets Chanachur (বোম্বে সুইটস চানাচুর)', 'Snacks', '1 packet (40g)', 40, 215, 6, 18, 13),
  food('pb015', 'Chanachur Small Handful (চানাচুর)', 'Snacks', '1 handful (25g)', 25, 135, 4, 11, 8),
  food('pb016', 'Potato Crackers (পটেটো ক্র্যাকার্স)', 'Snacks', '1 packet (30g)', 30, 150, 2, 18, 8),
  food('pb017', 'Ring Chips (রিং চিপস)', 'Snacks', '1 packet (25g)', 25, 125, 1.5, 16, 6),
];

