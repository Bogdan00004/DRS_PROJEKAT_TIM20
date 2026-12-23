// Zanimljivosti na dnu strana, provereno na internetu 23.12.2026.
// Svaka ima svoje sazvezdje: izlomljene linije na mrezi 100 x 80, a tacka bez linije je samo zvezda.
export const ZANIMLJIVOSTI = [
  { udica: "Vrh Everesta je nekada bio morsko dno.",
    prica: "U steni pri samom vrhu ima ostataka trilobita i morskih krinova.",
    crtez: ["72,40 55,20 30,22 10,40 28,56 52,58 72,40 90,22 86,40 90,58 72,40", "26,37"] },
  { udica: "Medvedica se porodi usred zimskog sna.",
    prica: "Mladunče je teško samo oko pola kilograma, a majka nastavi da drema.",
    crtez: ["8,40 16,28 22,22 28,27 48,20 72,22 86,32 90,46 88,70 78,70 74,52 48,54 42,70 32,70 30,50 18,46 8,40"] },
  { udica: "Na najvišem vrhu Britanije nađen je klavir.",
    prica: "Volonteri su 2006. čistili smeće sa Ben Nevisa i pronašli ga pod kamenjem. Falila mu je samo klavijatura.",
    crtez: ["14,38 30,8 78,18 88,38 88,48 14,48 14,38 88,38", "20,48 20,74", "50,48 50,74", "80,48 80,74"] },
  { udica: "Bernardinci nisu nosili burence oko vrata.",
    prica: "Naslikao im ga je 1820. jedan sedamnaestogodišnjak, i svi su mu poverovali.",
    crtez: ["10,30 18,22 26,14 34,24 36,36 74,34 90,18", "74,34 80,50 78,72", "10,30 14,38 28,38 34,52 70,52 80,50", "34,52 32,72", "18,44 28,44 28,54 18,54 18,44"] },
  { udica: "Vikanjem ne možeš da pokreneš lavinu.",
    prica: "Istraživači su izračunali da je krik oko sto puta preslab. To se dešava samo u filmovima.",
    crtez: ["30,32 12,34 12,48 30,50 74,70 74,12 30,32 30,50", "22,50 26,68 36,68 34,53", "84,28 90,41 84,54"] },
  { udica: "U planini možeš da sretneš džina sa oreolom.",
    prica: "To je tvoja senka na oblaku ispod tebe, a oko nje duga. Zove se Brokenska sablast.",
    crtez: ["50,4 63,9 68,22 63,35 50,40 37,35 32,22 37,9 50,4", "50,22 50,56", "28,48 50,42 72,48", "38,77 50,56 62,77"] },
  { udica: "Postoji sneg koji miriše na lubenicu.",
    prica: "Roze ga boje sićušne alge. Ipak, nemoj da ga probaš, stomak ti neće biti zahvalan.",
    crtez: ["10,26 90,26 80,50 64,66 50,70 36,66 20,50 10,26", "20,34 80,34 72,48 60,58 50,61 40,58 28,48 20,34", "38,42", "50,47", "62,42"] },
  { udica: "Rajnhold Mesner je 1986. na Tibetu sreo jetija.",
    prica: "Bar je tako izgledalo. Godinama je tragao za njim i zaključio da je to bio medved.",
    crtez: ["40,76 30,62 30,44 26,30 36,24 56,24 66,32 62,48 58,66 50,76 40,76", "24,17", "35,11", "46,8", "57,11", "67,18"] },
  { udica: "Ispod Tare teče reka duga tačno godinu.",
    prica: "Vrelo u Perućcu ima 365 metara, pa ga zovu Godina. Na kraju vodopadom skoči u Drinu.",
    crtez: ["6,14 36,14 38,56", "36,14 54,18 55,58", "54,18 70,28 71,56", "24,68 36,61 48,68 60,61 72,68 84,61 96,67"] },
  { udica: "Kule Đavolje varoši su, kaže legenda, okamenjeni svatovi.",
    prica: "Skamenili su se jer su se venčavali brat i sestra. Ima ih oko dvesta.",
    crtez: ["18,74 22,34 12,32 24,22 36,32 28,34 32,74", "42,74 46,20 36,18 50,6 64,18 54,20 58,74", "68,74 72,42 64,40 75,30 86,40 78,42 82,74"] },
  { udica: "U Rtnju je, kaže legenda, zarobljen čarobnjak.",
    prica: "Planina mu je progutala i zamak i blago, pa ga neki traže i danas.",
    crtez: ["30,60 6,66 50,75 94,66 70,60 58,30 52,6 40,28 30,60 50,64 70,60", "50,44"] },
  { udica: "Iznad Uvca krstari ptica sa krilima od skoro tri metra.",
    prica: "Početkom devedesetih u Srbiji je ostalo petnaestak parova beloglavog supa. Danas ih je preko sto.",
    crtez: ["2,34 20,16 44,26 50,16 56,26 80,16 98,34 78,30 57,40 60,58 50,54 40,58 43,40 22,30 2,34"] },
  { udica: "Kod Mokre Gore voz mora da nacrta osmicu.",
    prica: "Brdo je bilo prestrmo, pa se pruga uvija kroz 22 tunela da bi savladala 300 metara visine.",
    crtez: ["50,40 66,20 84,22 92,40 84,58 66,60 50,40 34,20 16,22 8,40 16,58 34,60 50,40"] },
  { udica: "Kora od banane na planini preživi i dve godine.",
    prica: "Na hladnom Ben Nevisu su kore bile više od pola sakupljenog smeća. Svoju ponesi kući.",
    crtez: ["24,18 14,22 18,44 34,62 56,68 78,62 90,48 72,50 52,48 34,36 24,18 22,8 15,10 14,22"] },
];

// Pocinje od nasumicne, pa ide redom: svaka sledeca strana dobija drugu
let redni = Math.floor(Math.random() * ZANIMLJIVOSTI.length);
let poslednja = null;
export function zanimljivostZa(strana) {
  if (strana !== poslednja) redni = (redni + 1) % ZANIMLJIVOSTI.length;
  poslednja = strana;
  return ZANIMLJIVOSTI[redni];
}
