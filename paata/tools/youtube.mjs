// Chart songs whose full audio the music labels have put on YouTube. These are YouTube's "Topic" uploads, which show the
// still album cover and no video. They play in YouTube's own player.
// With a free YouTube Data API key in YOUTUBE_KEY, each run also searches for chart songs that have none yet.
import { songKey, plain, version } from "../js/telugu.js";
// Found by hand: language, song, film, upload
export const KNOWN = [
  ["Telugu", "Rendu Hrudayalu", "SPIRIT", "M8sADD-bLAU"], ["Telugu", "Chuttamalle", "Devara", "nZiJTYiujUs"], ["Telugu", "Hukum", "Jailer", "-VTMDrY-e4Y"],
  ["Telugu", "Yenti Yenti", "Geetha Govindam", "7Qv4zAu_4vU"], ["Telugu", "Veera Veera", "OM", "ebrQN6zFBzU"], ["Telugu", "Veera Veera", "O.M", "ebrQN6zFBzU"],
  ["Tamil", "Veezha Veera", "OM", "wkz07LzGpcY"], ["Tamil", "Veezha Veera", "O.M", "wkz07LzGpcY"], ["Tamil", "Vellichudare", "Irandu Vaanam", "8tn3zoWnx7A"],
  ["Tamil", "Hukum - Thalaivar Alappara", "Jailer", "DsjRNPrvq6U"], ["Tamil", "Hukum Reloaded", "Jailer 2", "pl83FDSUto8"], ["Tamil", "Kissik", "Pushpa 2", "mQ3ItQjX4RM"],
  ["Tamil", "Vaseegara", "Minnalae", "PYgcJpC6WAQ"], ["Tamil", "Munbe Vaa", "Sillunu Oru Kadhal", "zVyo8I1Fe-c"],
  ["Telugu", "Maate Vinadhuga", "Taxiwaala", "g3tDx7Jud3E"], ["Telugu", "Naa Favourite Naa Pellam", "Janaka Ayithe Ganaka", "-kk5pSIYZt8"], ["Telugu", "Yedurangula Vaana", "18 Pages", "edM6cG9UdbU"],
  ["Telugu", "Boom Boom", "Dude", "_0YWdTIu3Ds"], ["Telugu", "Arerey Manasa", "Falaknuma Das", "pb1NL71uFBs"], ["Telugu", "Okkasari Cheppaleva", "Nuvvu Naaku Nachchav", "oWwMnVbrXr0"], ["Telugu", "Aaya Sher", "The Paradise", "lbEtG0ZjyJA"],
  ["Tamil", "Kutti Story", "Master", "NtyrdMgSRKY"], ["Tamil", "Thaensudare", "Lover", "cMg5-ixKzsI"], ["Tamil", "Pavazha Malli", "Think Indie", "tOaizzQG8Cw"], ["Tamil", "Oorum Blood", "Dude", "KmQiD0g6lZE"],
  ["Tamil", "Alaakaa Loova", "OM", "sVgnd4w315g"], ["Tamil", "Alaakaa Loova", "O.M", "sVgnd4w315g"], ["Tamil", "Aanandha Yaazhai", "Thangameenkal", "ff9Q9Nsu-Tc"],
  // Pawan Kalyan films, and more Prabhas films
  ["Telugu", "Dekho Dekho Gabbar Singh", "Gabbar", "0a05NDoqpZE"], ["Telugu", "Pillaa", "Gabbar", "G_LCPwNLMs0"], ["Telugu", "Akasam Ammayaithe", "Gabbar", "UueLhK0I1l0"],
  ["Telugu", "Aaradugula Bullet", "Attarrintiki", "TqUktaSrYaI"], ["Telugu", "Ninnu Chudagaane", "Attarrintiki", "QEgE1Lj1buM"], ["Telugu", "Bapu Gari Bommo", "Attarrintiki", "HpxH5R2jPd8"], ["Telugu", "Time to Party", "Attarrintiki", "VqCjk7VV-k8"],
  ["Telugu", "Gallo Thelina", "Jalsa", "0ntQzGCfWf8"], ["Telugu", "My Heart", "Jalsa", "t0T_87ZMk8w"], ["Telugu", "My Heart (Remix)", "Jalsa", "U3IMQHPVuhY"], ["Telugu", "Jalsa Jalsa (Remix)", "Jalsa", "uv15mrFgo6k"], ["Telugu", "Jenniper Lopez", "Jalsa", "rEFE9467bKU"],
  ["Telugu", "Premante", "Kushi", "509piS5oUpE"], ["Telugu", "Ye Mera Jaha", "Kushi", "foSBpcfuG_4"],
  ["Telugu", "Vayari Bhama", "Thammudu", "8U5TuPD4P6M"], ["Telugu", "Made in Andhra", "Thammudu", "xTOZRAr_pCo"], ["Telugu", "Edolavundi", "Thammudu", "FuAclHhGW6o"],
  ["Telugu", "Vevela Mainala Ganam", "Badri", "8THrhCFegls"],
  ["Telugu", "Narajugakura", "Johnny", "i_NfbLG3t5I"], ["Telugu", "Ee Chota Nuvvunna", "Johnny", "gz5iNEMdz2k"],
  ["Telugu", "Chitti Nadumune", "Gudumba", "s11Iiw7u3uA"], ["Telugu", "Chiguraku Chatu", "Gudumba", "DnUlCTjR1ZM"], ["Telugu", "Emantaro", "Gudumba", "0o3sLhOpaD8"], ["Telugu", "Le Le Lele", "Gudumba", "UWpEDA9oJYk"],
  ["Telugu", "Inte Inthinte", "Balu", "kIF9w9QIEcM"], ["Telugu", "Kannu Kottina", "Balu", "o2oTTVrh4z4"], ["Telugu", "Neelo Jarige", "Balu", "PBM4nK91eFo"], ["Telugu", "Athimettani", "Balu", "1vjrL2NwcCI"],
  ["Telugu", "Maro Masthi Maro", "Bangaram", "1q-FoDHd3Ys"],
  ["Telugu", "Nee Valle", "Annavaram", "Lineq0AZJBU"],
  ["Telugu", "Maaralente", "Komaram", "_B2xv7T-EO8"], ["Telugu", "Maham Maye", "Komaram", "0hEy-BucXxU"], ["Telugu", "Dochey", "Komaram", "u1kk4EHpeVw"], ["Telugu", "Power Star", "Komaram", "T7kCT7KYBPk"],
  ["Telugu", "Vayyarala", "Teenmaar", "bcaHcvuQy5w"], ["Telugu", "Barbi Bommaki", "Teenmaar", "2q7GmFncTnE"], ["Telugu", "Aale Bale", "Teenmaar", "_qDoIWIYf8k"], ["Telugu", "Gelupu Thalupule", "Teenmaar", "IcLjJ1oeAUI"],
  ["Telugu", "Ela Ela Naalo", "Panjaa", "Ae_p426KATc"], ["Telugu", "Paparayudu", "Panjaa", "YU8rDCBZeIM"],
  ["Telugu", "Extraordinary", "Cameraman", "IR_7uEwsIDg"],
  ["Telugu", "Khakhee Chokka", "Sardaar", "ERL0_HoIf6M"],
  ["Telugu", "Mira Mira Meesam", "Katamarayudu", "Vnw-943pVn8"], ["Telugu", "Laage Laage", "Katamarayudu", "QA59CfdNTCI"],
  ["Telugu", "Gaali Vaaluga", "Agnyaathavaasi", "d9ul2C4f3CU"], ["Telugu", "Baitikochi Chuste", "Agnyaathavaasi", "1tHsJBQ4fHo"], ["Telugu", "Dhaga Dhagamaney", "Agnyaathavaasi", "UULfxt4G-Zw"], ["Telugu", "AB Yevaro Nee Baby", "Agnyaathavaasi", "n3aPGt7G2E8"],
  ["Telugu", "La La Bheemla", "Bheemla", "34jxFvWEtt0"], ["Telugu", "Bheemla Nayak Title Song", "Bheemla", "vwDZelprT_E"], ["Telugu", "Adavi Gusagusalu", "Bheemla", "94fLrLx2Y2o"], ["Telugu", "Adavi Thalli Maata", "Bheemla", "L064upLlkSs"],
  ["Telugu", "Firestorm", "They", "Nh8ugPyL1FE"], ["Telugu", "Hungry Cheetah", "They", "t6Yvo3Mg3Qo"], ["Telugu", "Trance of Omi", "They", "7O-q7dPrtCo"], ["Telugu", "Guns and Roses", "They", "lN4w71AiO_o"], ["Telugu", "Washi Yo Washi", "They", "aZJ4TNRE8Kw"],
  ["Telugu", "College Blues", "Thammudu", "lcozM9A6Y14"],
  ["Telugu", "Padavi Datani", "Thammudu", "HIY-4cFzPh8"],
  ["Telugu", "Suswagatham", "", "_vKCrgXCWtk"],
  ["Telugu", "Hey Papa", "Gokulamlo", "Y9Wnfy2sNNw"],
  ["Telugu", "Prema O Prema", "Gokulamlo", "eNOCPzzyFNM"],
  ["Telugu", "Go Johnny", "Johnny", "b10gY-fEsh8"],
  ["Telugu", "Lussia", "Annavaram", "nGNZvNhKSEA"],
  ["Telugu", "Egiret Chilakamma", "Bangaram", "TDQvwAgoTNs"],
  ["Telugu", "Bangaram", "", "PicjW_rLw28"],
  ["Telugu", "Chiguru Bhoniya", "Teenmaar", "xjd0vS7s6dI"],
  ["Telugu", "Panjaa", "", "wRS8VF4y4fw"],
  ["Telugu", "Taladinchuku", "Cameraman", "OA8QQUcH6rU"],
  ["Telugu", "Mandu Baabulam", "Gabbar", "Z46BpR2Rgg4"],
  ["Telugu", "Dil Se", "Gabbar", "sDbpAvRvXxA"],
  ["Telugu", "Katam Rayuda", "Attarrintiki", "LXrwVjaj6nQ"],
  ["Telugu", "You & I", "Jalsa", "xJ1dqxaQVh8"],
  ["Telugu", "Nee Chepakallu", "Sardaar", "rvKbZ1Qn5lo"],
  ["Telugu", "Jivvu Jivvu", "Katamarayudu", "qETD4XPsyac"],
  ["Telugu", "Yelo Yedarilo Vaana", "Katamarayudu", "wBccNk2JYFw"],
  ["Telugu", "Netha Cheera", "Katamarayudu", "jn7L3A9i9cU"],
  ["Telugu", "Kanti Papa", "Vakeel", "mbdnc7F2Drs"],
  ["Telugu", "Bheemla Back On Duty", "Bheemla", "282oE8xU8YE"],
  ["Telugu", "O Sandamama", "Bheemla", "pquY5zf853w"],
  ["Telugu", "My Dear Markandeya", "BRO", "OJ6jKAWU1vs"],
  ["Telugu", "Jaanavule", "BRO", "IhqgqItn9Yw"],
  ["Telugu", "Okkasaari Putti", "BRO", "05AH2Xx6O7Q"],
  ["Telugu", "Bro Rap", "BRO", "IkiE16B5sNU"],
  ["Telugu", "The Rise of Ojas Gambheera", "They", "374zjNe__ZM"],
  ["Telugu", "Only Gambheera's Law", "They", "0QtRMe4lAq0"],
  ["Telugu", "The Return of Gambheera", "They", "6_-yTAbGvMI"],
  ["Telugu", "In the Streets of Fire", "They", "nqyQu9-8MMo"],
  ["Telugu", "Kollagottinadhiro", "Hari", "H5fXOyz45QU"],
  ["Telugu", "Kadhulu Kadhulu", "Munna", "YUAGGswudg0"],
  // Labels' own uploads that show one still picture, not the film. The last word is the channel, and it must stay that channel
  ["Telugu", "Ammaye", "Kushi", "rNDMLan2O-k", "Aditya Music"],
  ["Telugu", "Cheliya", "Kushi", "AN-F8Nt9Nwc", "Aditya Music PLAYBACK"],
  ["Telugu", "Jalsa Jalsa", "Jalsa", "ErYacVAOdZw", "Aditya Music"],
  ["Telugu", "Yey Chikittha", "Badri", "jddXdY8uI7k", "Aditya Music PLAYBACK"],
  ["Telugu", "Varamanti Manase", "Badri", "zTVYjZDjMqE", "Aditya Music PLAYBACK"],
  ["Telugu", "Bangala Kathamulo", "Badri", "_JtxSP4pvwE", "Aditya Music PLAYBACK"],
  ["Telugu", "Tauba Tauba", "Sardaar", "OzIL-v_OcRk", "Sony Music India"],
  ["Telugu", "O Pilla Shubhanalla", "Sardaar", "WJzR-rF19d4", "Sony Music India"],
  ["Telugu", "Aadevadanna Eedevadanna", "Sardaar", "AVRJOcSvdKk", "Sony Music India"],
  ["Telugu", "Manasuna", "Gokulamlo", "q6aDn9UIGrM", "Lahari Music"],
  ["Telugu", "Ooh Andi Pilla", "Gokulamlo", "JDETJtZLgTA", "Lahari Music"],
  ["Telugu", "Podde Erugani", "Gokulamlo", "3VRyeiiBKw4", "Lahari Music"],
  ["Telugu", "Andhala Seemalo", "Gokulamlo", "jr3E7pNSf0o", "Lahari Music Telugu"],
  ["Telugu", "Dekhlenge Saala", "Ustaad", "cVHTsUwlNY0"],
  ["Telugu", "Nachave Nizam Pori", "Varsham", "hjaNsXnCfOA"], ["Telugu", "Kopama Napina", "Varsham", "BUllhI3VYgw"],
  ["Telugu", "Aggipulla Lanti", "Mr", "4OaY62jxxjo"], ["Telugu", "Light Theesko", "Mr", "xyke5kfRAqY"],
  ["Telugu", "Sudue Sude", "Bujjigadu", "DGUBlyfmHXc"], ["Telugu", "Chitti Aayirey", "Bujjigadu", "aSmZYCKC1eI"],
  ["Telugu", "Vasthava", "Munna", "jw9dA5TKnsA"],
  ["Telugu", "Gundelo Valava", "Eeswar", "9M_JB8NLPN4"],
  // Prabhas films and more chart songs. Lengths match Apple's, except three Baahubali 2 songs that are 3 to 10 seconds shorter
  ["Telugu", "Vinaraa", "Salaar", "B8KBRMdmY8k"], ["Telugu", "Sooreede", "Salaar", "ORztTS91aHo"],
  ["Telugu", "Bhairava Anthem", "Kalki", "niUxZK12enc"], ["Telugu", "Theme Of Kalki", "Kalki", "Ru7wpojsZUc"], ["Telugu", "Ta Takkara", "Kalki", "_bM3sOv2_Bk"],
  ["Telugu", "Sahana Sahana", "Rajasaab", "PG44uSD4w6E"],
  ["Telugu", "Dhivara", "Baahubali", "2EFDdV6A3jE"], ["Telugu", "Pacha Bottasi", "Baahubali", "zaB5oLWv2mo"], ["Telugu", "Nippulaa Swasa Ga", "Baahubali", "fUP81PHZSgI"], ["Telugu", "Manohari", "Baahubali", "knIEVLap78I"], ["Telugu", "Saahore Baahubali", "Baahubali", "0EI_lkKM8kI"], ["Telugu", "Kannaa Nidurinchara", "Baahubali", "pFjBRY68dmk"], ["Telugu", "Oka Praanam", "Baahubali", "MkvkI1gSask"],
  ["Telugu", "Agni Skalana", "Chatrapathi", "InFzshsFRMU"], ["Telugu", "Mannela Tintivira", "Chatrapathi", "2qqAp50To7I"], ["Telugu", "Gundu Sudhi", "Chatrapathi", "n3vImsgOQl0"], ["Telugu", "Gala Gala", "Chatrapathi", "4UnjlFTXUvo"], ["Telugu", "Nallani Vannio", "Chatrapathi", "Y9x1cW7dZq4"],
  ["Telugu", "Ye Chota Nuvvunna", "Saaho", "S2bh7cM9XsU"],
  ["Telugu", "Nagumomu Thaarale", "Radhe", "4B5kqxbCp3E"], ["Telugu", "Ee Raathale", "Radhe", "pnN9DNmohoo"], ["Telugu", "Ninnele", "Radhe", "91kWBfkZCA4"],
  ["Telugu", "Chali Chaliga", "Mr", "iXr_G2Aky80"], ["Telugu", "Aakasam Badhalaina", "Mr", "rzaYmouOMas"], ["Telugu", "Rao Gari Abbai", "Mr", "OjeADDCk3Z4"],
  ["Telugu", "Neeve", "Darling", "ZqYdYQCW_oc"], ["Telugu", "Bulle", "Darling", "N07j1jT0dAc"], ["Telugu", "Inka Edho", "Darling", "WwIf6Gil4l4"], ["Telugu", "Yeyo", "Darling", "EN6gIz8_LK4"], ["Telugu", "Pranama", "Darling", "3tDbMSd_9-g"],
  ["Telugu", "My Name Is Billa", "Billa", "cNJLWXE5CrI"], ["Telugu", "Bommali", "Billa", "_jz74cAWcjs"], ["Telugu", "Ellora Silpanni", "Billa", "q1tDMTHKRK4"],
  ["Telugu", "Pandagala", "Mirchi", "W2CDFdnaerI"], ["Telugu", "Idhedho Bagundhe", "Mirchi", "_AICufHR9SM"], ["Telugu", "Yahoon Yahoon", "Mirchi", "e-YYjm6iA7I"],
  ["Telugu", "Nuvvasthanante", "Varsham", "QKMKGut44lw"], ["Telugu", "Joole Joole", "Varsham", "HQa5anD-WKM"],
  ["Telugu", "Muvvala Navakala", "Pournami", "L_WJn8OyzMY"], ["Telugu", "Bharata Vedamuga", "Pournami", "4pFaLLJGYEw"], ["Telugu", "Evaro Choodali", "Pournami", "RPEdAur1t9o"],
  ["Telugu", "Ek Niranjan", "", "0vY3MvrGby8"],
  ["Telugu", "Badhulu Thochanai", "Mr", "gjz67gkzkcE"], ["Telugu", "Chamakkuro", "Munna", "F8g00gmxnkI"], ["Telugu", "Nammina Na Madhi", "Raghavendra", "UZntfPDlqs4"], ["Telugu", "Dandaalayyaa", "Baahubali", "zm6ii92YXNI"],
  ["Telugu", "Oka Brundavanam", "Gharshana", "YmbYEcQFHdY"], ["Telugu", "Bangaru Kodi Petta", "Gharana", "TplPTYJQiZo"], ["Telugu", "Chandrullo Unde", "Nuvvostanante", "_LnEnslmV5M"],
  ["Telugu", "Love Me", "Bujjigadu", "Jxml7X_oPew"], ["Telugu", "Guchi Guchi", "Bujjigadu", "_DNaYIw9n3o"],
  ["Telugu", "Manassa", "Munna", "Y-YIH5sQCJc"],
  ["Telugu", "Ye Nomui Noichindo", "Yogi", "8Ii7myT7StA"], ["Telugu", "Gilli Gichchi", "Yogi", "JOPPb8Quu_o"],
  ["Telugu", "Meghama Maruvake", "Sitha", "iKQcZn6AODc"],
  ["Telugu", "Violin Song", "Idharammayilatho", "RM5m72mcoRE"],
  ["Telugu", "Nuvvemi Chesavu", "Pelli", "9DcebUWwo4g"],
  ["Telugu", "Yedemaina Sakhi", "Vikramasimha", "o5UVQsC1u00"],
  ["Telugu", "Cheliya Cheliya", "Gharshana", "I7Tkk1x_qmY"],
  ["Telugu", "Rana Kumbha", "Varanasi", "qBqpA-793SE"],
  ["Telugu", "Nanna Nuv Naa Pranam", "ANIMAL", "T33DenCJdrg"],
  ["Telugu", "Nuvvena", "Anand", "XRCNtUc854I"],
  ["Telugu", "O My Friend", "Happy Days", "NrSTl9fns0Q"],
  ["Telugu", "Yamaho Yama", "Chiruta", "bHX0ysFcdT8"],
  ["Telugu", "Bangaram", "Lenin", "zVdGWgzb-t4"],
  ["Telugu", "Neeru Neeru", "Khaidi No 150", "XRKaWr5N3jM"],
  ["Tamil", "FA FA FA", "O.M", "slL2-2sNW_E"],
  ["Tamil", "Roddy Theme", "Jailer 2", "uX-iyNO1zno"],
  ["Tamil", "OM Special Duty", "OM", "8MDmdvlh3VU"],
  ["Tamil", "O.M Special Duty", "O.M", "8MDmdvlh3VU"],
  ["Tamil", "Aeroplane", "Think Indie", "SXWIeMZy2UY"],
  ["Tamil", "Unfinished Business", "Jailer 2", "MERlCh2BRKA"],
  ["Tamil", "One Name", "Jailer 2", "MUIzn5TAkXE"],
  ["Tamil", "Ninnukori Varanam", "Agni Natchathiram", "wx_ED895QkY"],
  ["Tamil", "Magale", "Baththa", "Fqg1QYrD7ZA"],
  ["Tamil", "Hangova", "DC", "B6ppp6WBCKg"],
  ["Tamil", "Mannil Indha", "Keladi Kanmani", "SbKaWenqyow"],
  ["Tamil", "Rasathi Unna", "Vaidehi Kaathirundhaal", "DHq-0mDO4sI"],
  ["Tamil", "Oho Megam Vandhadho", "Mouna Ragam", "kf7MRp7586Q"],
  ["Tamil", "Jailer 2 Theme", "Jailer 2", "u-FGA9AiTNk"],
  ["Tamil", "Senjudare", "O.M", "HREHYd_-eds"],
  ["Tamil", "Oru Pere Varalaaru", "Jana Nayagan", "tD41hAie8jc"],
  ["Tamil", "Keladi Kanmani", "Pudhu Pudhu Arthangal", "YFNv4VVsyZk"],
  ["Tamil", "Theera Ulaa", "O Kadhal Kanmani", "IuJlrHAW33k"],
  ["Tamil", "Indha Maan", "Karakattakkaran", "6PbKDouKdPs"],
  ["Tamil", "Unnaale Unnaale", "Unnale Unnale", "iBcrcVqy9SE"],
  ["Tamil", "Kannae Kanmaniye", "Tere Ishk Mein", "IvIttRf7KFc"],
  ["Tamil", "Netru Ponavai", "Jailer 2", "LMS-DT9frh0"],
  ["Tamil", "Valaiyosai", "Sathya", "730vCCxY_UI"],
];
// Only an audio upload that other sites may play is kept
export const audioOnly = (status, d, label) => status === 200 && (label ? d?.author_name === label : / - Topic$/.test(d?.author_name || ""));
async function check(yt, label) {
  try { const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent("https://www.youtube.com/watch?v=" + yt)}`, { signal: AbortSignal.timeout(10000) }); if (r.status >= 500 || r.status === 429) return true; return audioOnly(r.status, r.ok ? await r.json() : null, label); } catch { return true; } // no answer today, so keep it
}
const flat = (x) => plain(x).replace(/ /g, ""), OTHER = { Telugu: /\b(tamil|hindi|kannada|malayalam)\b/i, Tamil: /\b(telugu|hindi|kannada|malayalam)\b/i };
const text = (x) => String(x || "").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&amp;/g, "&");
// The search result that is this very song: an audio upload, the same title, no other language, and the same film or singer
export function pick(song, items) {
  const title = flat(song.title), film = flat(song.film), people = song.artist.split(/,|&/).map(flat).filter((x) => x.length > 4);
  return items.find(({ id, snippet: n }) => {
    const name = text(n.title), all = `${name} ${text(n.description)} ${n.channelTitle}`; if (!id?.videoId || !audioOnly(200, { author_name: n.channelTitle }) || OTHER[song.genre].test(all) || version(name) !== version(song.title)) return false;
    const its = flat(name.replace(/[([]\s*from\b.*$/i, "").replace(/\s*-\s*(telugu|tamil)\s*$/i, "")), a = flat(all.replace(/[()[\]]/g, " "));
    return its === title && ((film.length > 2 && a.includes(film)) || people.some((x) => a.includes(x)));
  })?.id.videoId;
}
const length = (d) => { const m = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(d || "") || []; return (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0); };
// Plays on other sites, plays in India, and is longer than a clip
export const plays = (v) => { const r = v.contentDetails?.regionRestriction; return v.status?.embeddable !== false && length(v.contentDetails?.duration) >= 60 && !r?.blocked?.includes("IN") && !(r?.allowed && !r.allowed.includes("IN")); };
const api = async (path, q, key) => { const r = await fetch(`https://www.googleapis.com/youtube/v3/${path}?${new URLSearchParams(q)}`, { headers: { "X-Goog-Api-Key": key }, signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error(`YouTube answered ${r.status} ${(await r.json().catch(() => ({}))).error?.errors?.[0]?.reason || ""}`); return r.json(); };
const SEARCHES = 45, WAIT = 14 * 864e5; // a free key allows 100 searches a day, and there are two runs; songs not found are tried again after two weeks
export async function youtube(songs = [], old = {}, key = process.env.YOUTUBE_KEY, now = Date.now()) {
  const ok = await Promise.all(KNOWN.map((k) => check(k[3], k[4]))), yt = { ...old.yt }, tried = { ...old.tried };
  KNOWN.forEach(([genre, title, film, id], i) => { const k = songKey({ genre, title, film }); if (ok[i]) yt[k] = id; else { delete yt[k]; console.log("no longer plays:", title); } });
  if (!key) { console.log(Object.keys(yt).length, "full songs on YouTube. Add the YOUTUBE_KEY secret to find more."); return { yt, tried }; }
  const keep = async (ids) => { const good = new Set(); for (let i = 0; i < ids.length; i += 50) for (const v of (await api("videos", { part: "contentDetails,status", id: ids.slice(i, i + 50).join(","), maxResults: 50 }, key)).items) if (plays(v)) good.add(v.id); return good; };
  const got = {}; let n = 0;
  try {
    for (const s of [...songs].sort((a, b) => (a.rank || 999) - (b.rank || 999))) {
      const k = songKey(s); if (yt[k] || got[k] || now - (tried[k] || 0) < WAIT) continue; if (n++ >= SEARCHES) break;
      const r = await api("search", { part: "snippet", type: "video", videoEmbeddable: "true", regionCode: "IN", maxResults: 15, q: `${s.title} ${s.film} ${s.genre} topic` }, key), id = pick(s, r.items || []); tried[k] = now; if (id) got[k] = id;
    }
  } catch (e) { console.log("search stopped:", e.message); }
  const all = { ...yt, ...got }; let out = all; try { const good = await keep([...new Set(Object.values(all))]); out = Object.fromEntries(Object.entries(all).filter(([, id]) => good.has(id))); } catch (e) { out = yt; for (const k in got) delete tried[k]; console.log("not checked:", e.message); }
  console.log(`${Object.keys(out).length} full songs on YouTube, ${Object.keys(got).length} new from ${Math.min(n, SEARCHES)} searches; ${songs.filter((s) => s.rank && out[songKey(s)]).length} of ${songs.filter((s) => s.rank).length} chart songs`);
  return { yt: out, tried };
}
