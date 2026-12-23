// Миниатюры для портретов. Слои рисуются снизу вверх в поле 40 × 40.
type Detail = { label: string; layers: [string, string][] };
const gold = "#ffc348", red = "#ff5146", mint = "#66dfb5", sky = "#89ccff", ink = "#25212a", lilac = "#bea1ff";
export const mentorDetails: Record<string, Detail> = {
  sviridovich: { label: "Слайд с числом пи", layers: [
    [ink, "M20 28V32L13 37M20 32L27 37"],
    [mint, "M5 8H35V29H5Z"],
    [gold, "M3 4H37V9H3Z"],
    ["none", "M11 17Q12 14 15 14H28M17 14L15 25M24 14V23Q24 26 28 24"]
  ]},
  akopyan: { label: "Робот", layers: [
    [sky, "M20 12V6 M3 19H37V27H3Z"],
    [red, "M17 6a3 3 0 1 0 6 0a3 3 0 1 0 -6 0"],
    [gold, "M11 12H29Q34 12 34 17V29Q34 34 29 34H11Q6 34 6 29V17Q6 12 11 12Z"],
    [ink, "M14 20v3M26 20v3M16 28h8"]
  ]},
  berdyugin: { label: "Английское приветствие", layers: [
    [gold, "M11 5H29Q37 5 37 13V22Q37 30 29 30H18L8 37L10 30Q3 29 3 22V13Q3 5 11 5Z"],
    [ink, "M11 12V23M19 12V23M11 17H19M25 12V23M30 12V18M30 23v.2"]
  ]},
  gladkikh: { label: "Окно с кодом", layers: [
    [mint, "M7 6H33Q37 6 37 10V30Q37 34 33 34H7Q3 34 3 30V10Q3 6 7 6Z"],
    ["none", "M3 13H37M9 9.5h.2M14 9.5h.2M14 19l-5 4 5 4M26 19l5 4-5 4M22 17l-4 12"]
  ]},
  gubina: { label: "План занятий", layers: [
    [gold, "M7 6H33V37H7Z"], ["white","M11 10H29V33H11Z"],
    [red, "M14 11V5H17Q20 0 23 5H26V11Z"], ["none","M14 20l4 4 8-8M15 28h10"]
  ]},
  esarev: { label: "Очки виртуальной реальности", layers: [
    [ink,"M6 17L11 7H29L34 17Z"],
    [lilac,"M8 13H32Q37 13 37 18V27Q37 32 32 32H26L22 27H18L14 32H8Q3 32 3 27V18Q3 13 8 13Z"],
    [ink,"M10 19H30V23H10Z"]
  ]},
  zhut: { label: "Гаечный ключ", layers: [
    [sky,"M24 4Q15 7 17 17L4 29Q1 36 10 37L23 23Q36 26 37 12L30 17L24 11L29 4Z"],
    [gold,"M7 32a2 2 0 1 0 4 0a2 2 0 1 0 -4 0"]
  ]},
  karpusheva: { label: "Кинохлопушка", layers: [
    [ink,"M5 16H35V35H5ZM4 10L33 3L35 10L6 17Z"],
    ["white","M7 10L13 9L10 15L5 16ZM20 7L26 5L23 12L17 13ZM8 17H15L19 23H12ZM22 17H29L33 23H26Z"],
    [red,"M17 25L25 29L17 33Z"]
  ]},
  krupp: { label: "Студийный микрофон", layers: [
    [red,"M13 11a7 7 0 0 1 14 0V19a7 7 0 0 1 -14 0Z"],
    ["none","M8 18a12 12 0 0 0 24 0M20 30V36M13 36H27M13 12H18M13 17H18M27 12H23M27 17H23"]
  ]},
  matantsev: { label: "График данных", layers: [
    [mint,"M4 35V24H12V35Z"],[gold,"M16 35V19H24V35Z"],[sky,"M28 35V13H36V35Z"],
    ["none","M5 17L15 9L21 12L34 3M27 3H34V9"]
  ]},
  samedov: { label: "Трёхмерный куб", layers: [
    [sky,"M20 3L35 11V28L20 37L5 28V11Z"],[lilac,"M20 20L35 11V28L20 37Z"],
    [mint,"M20 3L35 11L20 20L5 11Z"]
  ]},
  sidorov: { label: "Шахматный конь", layers: [
    [gold,"M10 31Q11 24 21 16L12 20L5 16L15 7V3L21 6Q34 6 32 31Z"],
    [ink,"M18 11h.4"],[red,"M7 31H33L35 37H5Z"]
  ]},
  cheburakhina: { label: "Робот-манипулятор", layers: [
    [gold,"M8 30L5 14L23 5L27 11L13 18L16 30ZM6 30H20L23 36H3Z"],
    [sky,"M5 15a5 5 0 1 0 10 0a5 5 0 1 0 -10 0M21 9a4 4 0 1 0 8 0a4 4 0 1 0 -8 0"],
    ["none","M27 12L30 18M26 28L23 22L30 18L37 22L34 28"]
  ]},
  sharafislamova: { label: "Карандаш дизайнера", layers: [
    [gold,"M4 36L7 25L28 4L36 12L15 33Z"],[red,"M23 9L28 4L36 12L31 17Z"],
    ["white","M4 36L7 25L15 33Z"],[ink,"M4 36L5 31L9 35ZM12 28L26 14"]
  ]}
};
