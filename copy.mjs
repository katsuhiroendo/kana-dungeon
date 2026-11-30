export const languages = [
  ['en', 'English'], ['vi', 'Tiếng Việt'], ['th', 'ไทย'], ['ms', 'Bahasa Melayu'],
  ['id', 'Bahasa Indonesia'], ['es', 'Español'], ['ja', '日本語']
];

const keys = ['title', 'chapter', 'description', 'map', 'begin', 'resume', 'reset', 'learn', 'learnBody',
  'listen', 'question', 'choose', 'tryAgain', 'hint', 'openPath', 'move', 'ready', 'cleared', 'treasure',
  'collection', 'back', 'location', 'empty', 'gate', 'chest', 'up', 'left', 'down', 'right', 'cannotSave'];

const strings = [
  ['Kana Dungeon','01 / HIRAGANA FOREST','Follow the forest path. Listen to the forest spirit, choose the right letter, and open the treasure chest.','Forest entrance','Begin adventure','Continue','Play again','Meet your first kana','Listen to this sound. You’ll need it at the forest gate.','Listen','The forest gate','Listen and choose the matching hiragana.','Try again. Listen once more.','Look for this letter','Gate opened! Follow the path to the chest.','Tap a nearby path tile or use the arrow keys.','Begin to enter the forest.','Treasure found!','Open the chest','Listen again to the phrases you solved','Back to the path','You','Path','Forest gate','Treasure chest','Up','Left','Down','Right','Progress could not be saved on this device.'],
  ['Kana Dungeon','01 / RỪNG HIRAGANA','Đi theo đường rừng. Nghe tiếng, chọn chữ đúng và mở rương báu.','Lối vào rừng','Bắt đầu','Tiếp tục','Chơi lại','Làm quen với chữ đầu tiên','Hãy nghe âm này. Bạn sẽ cần nó ở cổng rừng.','Nghe','Cổng rừng','Nghe rồi chọn chữ hiragana phù hợp.','Thử lại. Hãy nghe thêm một lần.','Tìm chữ này','Cổng đã mở! Hãy đi đến rương báu.','Chạm vào ô đường bên cạnh hoặc dùng phím mũi tên.','Bắt đầu để vào rừng.','Tìm thấy kho báu!','Mở rương','Nghe lại các cụm từ đã giải','Quay lại đường đi','Bạn','Đường đi','Cổng rừng','Rương báu','Lên','Trái','Xuống','Phải','Không thể lưu tiến độ trên thiết bị này.'],
  ['Kana Dungeon','01 / ป่าฮิรางานะ','เดินตามทางในป่า ฟังเสียง เลือกตัวอักษรที่ตรงกัน แล้วเปิดหีบสมบัติ','ทางเข้าป่า','เริ่มผจญภัย','เล่นต่อ','เล่นอีกครั้ง','รู้จักตัวอักษรแรก','ฟังเสียงนี้ คุณจะใช้เสียงนี้ที่ประตูป่า','ฟัง','ประตูป่า','ฟังแล้วเลือกฮิรางานะที่ตรงกับเสียง','ลองอีกครั้ง ฟังเสียงอีกที','มองหาตัวอักษรนี้','ประตูเปิดแล้ว! เดินตามทางไปที่หีบ','แตะช่องทางเดินข้าง ๆ หรือใช้ปุ่มลูกศร','กดเริ่มเพื่อเข้าป่า','พบสมบัติแล้ว!','เปิดหีบ','ฟังวลีที่ตอบถูกอีกครั้ง','กลับไปที่ทางเดิน','คุณ','ทางเดิน','ประตูป่า','หีบสมบัติ','ขึ้น','ซ้าย','ลง','ขวา','บันทึกความคืบหน้าบนอุปกรณ์นี้ไม่ได้'],
  ['Kana Dungeon','01 / HUTAN HIRAGANA','Ikuti laluan hutan. Dengar bunyi, pilih huruf yang tepat dan buka peti harta.','Pintu masuk hutan','Mulakan pengembaraan','Sambung','Main lagi','Kenali kana pertama','Dengar bunyi ini. Anda akan memerlukannya di pintu hutan.','Dengar','Pintu hutan','Dengar dan pilih hiragana yang sepadan.','Cuba lagi. Dengar sekali lagi.','Cari huruf ini','Pintu terbuka! Ikuti laluan ke peti.','Ketik petak bersebelahan atau gunakan kekunci anak panah.','Mulakan untuk masuk ke hutan.','Harta ditemui!','Buka peti','Dengar semula frasa yang dijawab','Kembali ke laluan','Anda','Laluan','Pintu hutan','Peti harta','Atas','Kiri','Bawah','Kanan','Kemajuan tidak dapat disimpan pada peranti ini.'],
  ['Kana Dungeon','01 / HUTAN HIRAGANA','Ikuti jalan di hutan. Dengarkan bunyi, pilih huruf yang tepat, lalu buka peti harta.','Pintu masuk hutan','Mulai petualangan','Lanjutkan','Main lagi','Kenali kana pertama','Dengarkan bunyi ini. Kamu akan membutuhkannya di gerbang hutan.','Dengarkan','Gerbang hutan','Dengarkan dan pilih hiragana yang sesuai.','Coba lagi. Dengarkan sekali lagi.','Cari huruf ini','Gerbang terbuka! Ikuti jalan ke peti.','Ketuk petak di sebelahmu atau gunakan tombol arah.','Mulai untuk masuk ke hutan.','Harta ditemukan!','Buka peti','Dengarkan lagi frasa yang sudah dijawab','Kembali ke jalan','Kamu','Jalan','Gerbang hutan','Peti harta','Atas','Kiri','Bawah','Kanan','Progres tidak dapat disimpan di perangkat ini.'],
  ['Kana Dungeon','01 / BOSQUE HIRAGANA','Sigue el sendero del bosque. Escucha el sonido, elige la letra correcta y abre el cofre.','Entrada al bosque','Empezar aventura','Continuar','Jugar de nuevo','Conoce tu primer kana','Escucha este sonido. Lo necesitarás en la puerta del bosque.','Escuchar','La puerta del bosque','Escucha y elige el hiragana que corresponda.','Inténtalo de nuevo. Vuelve a escuchar.','Busca esta letra','¡Puerta abierta! Sigue el camino hasta el cofre.','Toca una casilla vecina o usa las flechas.','Empieza para entrar al bosque.','¡Tesoro encontrado!','Abrir el cofre','Vuelve a escuchar las frases que resolviste','Volver al sendero','Tú','Sendero','Puerta del bosque','Cofre del tesoro','Arriba','Izquierda','Abajo','Derecha','No se pudo guardar el progreso en este dispositivo.'],
  ['かなダンジョン','01 / ひらがなの もり','もりを すすもう。おとを きいて、ぴったりの ひらがなを えらび、たからばこを あけよう。','もりの いりぐち','ぼうけんを はじめる','つづきから','もういちど あそぶ','はじめての ひらがな','おとを きこう。もりの とびらで つかうよ。','きく','もりの とびら','おとを きいて、あう ひらがなを えらぼう。','もういちど きいて みよう。','この もじを さがそう','とびらが あいた！ たからばこへ すすもう。','となりの みちを タップするか、やじるしキーを おそう。','はじめる ボタンで もりに はいろう。','たからものを みつけた！','たからばこを あける','といた ことばを もういちど きこう','みちに もどる','じぶん','みち','もりの とびら','たからばこ','うえ','ひだり','した','みぎ','この ききでは きろくを ほぞん できませんでした。']
];
export const copy = Object.fromEntries(languages.map(([code], index) =>
  [code, Object.fromEntries(keys.map((key, i) => [key, strings[index][i]]))]));

const additions = [
  ['Correct!', 'Next maze'], ['Đúng rồi!', 'Mê cung tiếp theo'], ['ถูกต้อง!', 'เขาวงกตถัดไป'],
  ['Betul!', 'Maze seterusnya'], ['Benar!', 'Labirin berikutnya'], ['¡Correcto!', 'Siguiente laberinto'],
  ['せいかい！', 'つぎの めいろへ']
];
languages.forEach(([code], index) => {
  const [correct, next] = additions[index];
  Object.assign(copy[code], {correct, next});
});

const eventKeys = ['surprise','choiceKeys','crackedWall','wallListen','wallOpened','river','mountain','village'];
const eventCopy = [
  ['A forest spirit appeared!','Arrow keys to choose · Space to confirm','Cracked wall','Listen and choose the hiragana to break the wall.','A new path opened!','River','Mountain','Village'],
  ['Linh vật rừng xuất hiện!','Dùng phím mũi tên để chọn, phím cách để xác nhận','Tường nứt','Nghe và chọn chữ hiragana đúng để phá tường.','Một lối mới đã mở!','Sông','Núi','Làng'],
  ['ภูตป่าปรากฏตัว!','ใช้ปุ่มลูกศรเพื่อเลือก และปุ่มเว้นวรรคเพื่อยืนยัน','กำแพงร้าว','ฟังแล้วเลือกฮิรางานะที่ตรงกับเสียงเพื่อทุบกำแพง','ทางใหม่เปิดแล้ว!','แม่น้ำ','ภูเขา','หมู่บ้าน'],
  ['Semangat hutan muncul!','Kekunci anak panah untuk memilih · Ruang untuk mengesahkan','Dinding retak','Dengar dan pilih hiragana yang sepadan untuk memecahkan dinding.','Laluan baharu terbuka!','Sungai','Gunung','Kampung'],
  ['Roh hutan muncul!','Tombol arah untuk memilih · Spasi untuk memastikan','Dinding retak','Dengarkan dan pilih hiragana yang sesuai untuk menghancurkan dinding.','Jalan baru terbuka!','Sungai','Gunung','Desa'],
  ['¡Apareció un espíritu del bosque!','Flechas para elegir · Espacio para confirmar','Muro agrietado','Escucha y elige el hiragana correcto para romper el muro.','¡Se abrió un camino nuevo!','Río','Montaña','Pueblo'],
  ['モンスターが あらわれた！','やじるしキーで えらぶ ・ スペースで きめる','ひびの はいった かべ','おとを きいて、あう ひらがなを えらぶと、かべが こわれるよ。','あたらしい みちが あいた！','かわ','やま','むら']
];
languages.forEach(([code], index) => {
  for (const [i, key] of eventKeys.entries()) copy[code][key] = eventCopy[index][i];
});

const rockCopy = [
  ['Kana rock','Choose the hiragana that matches the letters on the rock.','Try a different hiragana.','The rock broke! The path is open.'],
  ['Tảng đá kana','Chọn chữ hiragana tương ứng với chữ trên tảng đá.','Hãy chọn chữ hiragana khác.','Tảng đá vỡ rồi! Đường đã mở.'],
  ['หินคานะ','เลือกฮิรางานะที่ตรงกับอักษรบนก้อนหิน','ลองเลือกฮิรางานะตัวอื่น','หินแตกแล้ว! ทางเปิดแล้ว'],
  ['Batu kana','Pilih hiragana yang sepadan dengan huruf pada batu.','Cuba huruf hiragana yang lain.','Batu pecah! Laluan terbuka.'],
  ['Batu kana','Pilih hiragana yang sesuai dengan huruf pada batu.','Coba hiragana yang lain.','Batu pecah! Jalan terbuka.'],
  ['Roca kana','Elige el hiragana que corresponde a las letras de la roca.','Prueba con otro hiragana.','¡La roca se rompió y el camino quedó libre!'],
  ['ひらがなの いわ','いわの ローマじに あう ひらがなを えらぼう。','ちがう ひらがなを えらんで みよう。','いわが くだけた！ みちを すすめるよ。']
];
languages.forEach(([code], index) => {
  const [kanaRock,rockChoose,rockRetry,rockOpened] = rockCopy[index];
  Object.assign(copy[code], {kanaRock,rockChoose,rockRetry,rockOpened});
});

const gameKeys = ['roulette','draw','rps','ladder','rouletteHelp','drawHelp','rpsHelp','ladderHelp','gameWin','gameLose','gameTie','gameResult','rockHand','paperHand','scissorsHand'];
const gameCopy = [
  ['Mountain roulette','Village lucky draw','Mountain rock-paper-scissors','Village ladder lottery','Choose a symbol and spin the wheel.','Choose one of the three tickets.','Choose rock, paper, or scissors.','Choose a path. Follow the ladder to the star.','You won! The path is open.','Try again. The path is still closed.','A tie! Try again.','Result','Rock','Paper','Scissors'],
  ['Vòng quay trên núi','Bốc thăm trong làng','Oẳn tù tì trên núi','Bốc thăm theo đường thang','Chọn một biểu tượng và quay vòng.','Chọn một trong ba lá thăm.','Chọn búa, bao hoặc kéo.','Chọn một đường và đi theo thang tới ngôi sao.','Bạn thắng! Đường đã mở.','Thử lại. Đường vẫn đóng.','Hòa! Thử lại nhé.','Kết quả','Búa','Bao','Kéo'],
  ['วงล้อบนภูเขา','จับฉลากในหมู่บ้าน','เป่ายิ้งฉุบบนภูเขา','จับฉลากบันไดในหมู่บ้าน','เลือกสัญลักษณ์แล้วหมุนวงล้อ','เลือกฉลากหนึ่งใบจากสามใบ','เลือกค้อน กระดาษ หรือกรรไกร','เลือกทางเดินแล้วตามบันไดไปยังดาว','ชนะแล้ว! ทางเปิดแล้ว','ลองใหม่ ทางยังปิดอยู่','เสมอ! ลองใหม่','ผลลัพธ์','ค้อน','กระดาษ','กรรไกร'],
  ['Roda putar gunung','Cabutan bertuah kampung','Batu-kertas-gunting di gunung','Loteri tangga kampung','Pilih simbol dan putar roda.','Pilih satu daripada tiga tiket.','Pilih batu, kertas atau gunting.','Pilih laluan dan ikut tangga ke bintang.','Anda menang! Laluan terbuka.','Cuba lagi. Laluan masih tertutup.','Seri! Cuba lagi.','Keputusan','Batu','Kertas','Gunting'],
  ['Roda putar gunung','Undian desa','Batu-kertas-gunting di gunung','Undian tangga desa','Pilih simbol dan putar roda.','Pilih satu dari tiga tiket.','Pilih batu, kertas, atau gunting.','Pilih jalur dan ikuti tangga ke bintang.','Kamu menang! Jalan terbuka.','Coba lagi. Jalan masih tertutup.','Seri! Coba lagi.','Hasil','Batu','Kertas','Gunting'],
  ['Ruleta de la montaña','Sorteo del pueblo','Piedra, papel o tijeras en la montaña','Sorteo de escaleras del pueblo','Elige un símbolo y gira la ruleta.','Elige uno de los tres boletos.','Elige piedra, papel o tijeras.','Elige un camino y sigue la escalera hasta la estrella.','¡Ganaste! El camino está abierto.','Inténtalo de nuevo. El camino sigue cerrado.','¡Empate! Inténtalo de nuevo.','Resultado','Piedra','Papel','Tijeras'],
  ['やまの ルーレット','むらの くじびき','やまの じゃんけん','むらの あみだくじ','しるしを えらんで、ルーレットを まわそう。','３まいの くじから、１まい えらぼう。','グー・パー・チョキから えらぼう。','いりぐちを えらんで、ほしに たどりつこう。','かった！ みちが あいたよ。','もういちど。みちは まだ とじているよ。','あいこ！ もういちど。','けっか','グー','パー','チョキ']
];
languages.forEach(([code], index) => {
  for (const [i,key] of gameKeys.entries()) copy[code][key] = gameCopy[index][i];
});

const riverCopy = [
  ['River crossing','Pick a stepping stone. Only one will hold you.'],
  ['Qua sông','Chọn một hòn đá để bước lên. Chỉ có một hòn đá chắc chắn.'],
  ['ข้ามแม่น้ำ','เลือกหินสำหรับเหยียบ มีเพียงก้อนเดียวที่รับน้ำหนักได้'],
  ['Menyeberangi sungai','Pilih batu pijakan. Hanya satu batu cukup kukuh.'],
  ['Menyeberangi sungai','Pilih batu pijakan. Hanya satu yang cukup kokoh.'],
  ['Cruce del río','Elige una piedra para cruzar. Solo una aguantará tu peso.'],
  ['かわの とびいし','いしを ひとつ えらぼう。']
];
languages.forEach(([code], index) => {
  const [riverCrossing,riverCrossingHelp] = riverCopy[index];
  Object.assign(copy[code], {riverCrossing,riverCrossingHelp});
});

const audioCopy = [
  ['Sound','Music','Effects','Pronunciation'],
  ['Âm thanh','Nhạc nền','Hiệu ứng','Phát âm'],
  ['เสียง','เพลงพื้นหลัง','เอฟเฟกต์เสียง','การออกเสียง'],
  ['Bunyi','Muzik','Kesan bunyi','Sebutan'],
  ['Suara','Musik','Efek suara','Pelafalan'],
  ['Sonido','Música','Efectos','Pronunciación'],
  ['おと','BGM','こうかおん','はつおん']
];
languages.forEach(([code], index) => {
  const [audio,music,effects,voice] = audioCopy[index];
  Object.assign(copy[code], {audio,music,effects,voice});
});

const scoreCopy = [
  ['Stage score','Total score','Scoring','Monster +{monster} · Rock +60 · Wall +80 · Minigame +{minigame} / miss −10 · Chest +{chest} · Wrong kana −10'],
  ['Điểm màn','Tổng điểm','Cách tính điểm','Quái vật +{monster} · Đá +60 · Tường +80 · Trò chơi nhỏ +{minigame} / thua −10 · Rương +{chest} · Sai kana −10'],
  ['คะแนนด่าน','คะแนนรวม','วิธีคิดคะแนน','มอนสเตอร์ +{monster} · หิน +60 · กำแพง +80 · มินิเกม +{minigame} / แพ้ −10 · หีบ +{chest} · ตอบคานะผิด −10'],
  ['Markah peringkat','Jumlah markah','Cara pengiraan','Raksasa +{monster} · Batu +60 · Dinding +80 · Permainan mini +{minigame} / kalah −10 · Peti +{chest} · Kana salah −10'],
  ['Skor tahap','Skor total','Cara menghitung skor','Monster +{monster} · Batu +60 · Dinding +80 · Gim mini +{minigame} / kalah −10 · Peti +{chest} · Kana salah −10'],
  ['Puntos del nivel','Puntuación total','Cómo puntuar','Monstruo +{monster} · Roca +60 · Muro +80 · Minijuego +{minigame} / fallo −10 · Cofre +{chest} · Kana incorrecto −10'],
  ['ステージ とくてん','ごうけい とくてん','てんすうの ルール','モンスター +{monster} ・ いわ +60 ・ かべ +80 ・ ミニゲーム +{minigame}／はずれ −10 ・ たからばこ +{chest} ・ もじの まちがい −10']
];
languages.forEach(([code], index) => {
  const [stageScore,totalScore,scoreRules,scoreGuide] = scoreCopy[index];
  Object.assign(copy[code], {stageScore,totalScore,scoreRules,scoreGuide});
});

const battleControls = [
  'Press Space while your letter is lit, or tap a card.',
  'Nhấn phím cách khi chữ cần chọn sáng lên, hoặc chạm vào thẻ.',
  'กดปุ่มเว้นวรรคเมื่อตัวอักษรที่ต้องการสว่าง หรือแตะการ์ด',
  'Tekan Ruang apabila huruf menyala, atau ketik kad.',
  'Tekan Spasi saat huruf menyala, atau ketuk kartu.',
  'Pulsa Espacio cuando se ilumine tu letra, o toca una carta.',
  'もじが ひかったら スペースキー！'
];
languages.forEach(([code], index) => { copy[code].battleKeys = battleControls[index]; });

const battleExtras = [
  ['Language','The monster dodged! Listen and try again.'],
  ['Ngôn ngữ','Quái vật đã né! Hãy nghe rồi thử lại.'],
  ['ภาษา','มอนสเตอร์หลบได้! ฟังแล้วลองใหม่'],
  ['Bahasa','Raksasa mengelak! Dengar dan cuba lagi.'],
  ['Bahasa','Monster menghindar! Dengarkan dan coba lagi.'],
  ['Idioma','¡El monstruo esquivó el ataque! Escucha e inténtalo otra vez.'],
  ['げんご','モンスターに よけられた！ おとを きいて もういちど。']
];
languages.forEach(([code], index) => {
  const [language,battleMiss] = battleExtras[index];
  Object.assign(copy[code], {language,battleMiss});
});

const endingCopy = [
  ['Ending', 'Skip video'], ['Đoạn kết', 'Bỏ qua video'], ['ฉากจบ', 'ข้ามวิดีโอ'],
  ['Penutup', 'Langkau video'], ['Penutup', 'Lewati video'], ['Final', 'Omitir vídeo'],
  ['エンディング', 'どうがを スキップ'],
];
languages.forEach(([code], index) => {
  [copy[code].ending, copy[code].skipEnding] = endingCopy[index];
});

const courseStrings = [
  ['Course','Hiragana','Katakana','Kanji N5','Kanji N4','Listen and choose the missing character.','Choose the character that matches the clue on the rock.','Try a different character.','Listen and choose the matching character to break the wall.','Meet your first character','Save and exit','Progress saved. Choose Continue to return.'],
  ['Khóa học','Hiragana','Katakana','Kanji N5','Kanji N4','Nghe và chọn ký tự còn thiếu.','Chọn ký tự khớp với gợi ý trên đá.','Thử một ký tự khác.','Nghe và chọn ký tự đúng để phá tường.','Làm quen với ký tự đầu tiên','Lưu và thoát','Đã lưu. Chọn Tiếp tục để quay lại.'],
  ['ด่านการเรียน','ฮิรางานะ','คาตากานะ','คันจิ N5','คันจิ N4','ฟังแล้วเลือกตัวอักษรที่หายไป','เลือกตัวอักษรที่ตรงกับคำใบ้บนหิน','ลองเลือกตัวอักษรอื่น','ฟังและเลือกตัวอักษรให้ถูกเพื่อทำลายกำแพง','รู้จักตัวอักษรแรก','บันทึกและออก','บันทึกแล้ว เลือกเล่นต่อเพื่อกลับมา'],
  ['Kursus','Hiragana','Katakana','Kanji N5','Kanji N4','Dengar dan pilih aksara yang hilang.','Pilih aksara yang sepadan dengan petunjuk pada batu.','Cuba aksara lain.','Dengar dan pilih aksara yang betul untuk memecahkan dinding.','Kenali aksara pertama','Simpan dan keluar','Kemajuan disimpan. Pilih Sambung untuk kembali.'],
  ['Kursus','Hiragana','Katakana','Kanji N5','Kanji N4','Dengarkan dan pilih karakter yang hilang.','Pilih karakter yang sesuai dengan petunjuk pada batu.','Coba karakter lain.','Dengarkan dan pilih karakter yang tepat untuk menghancurkan dinding.','Kenali karakter pertama','Simpan dan keluar','Progres disimpan. Pilih Lanjutkan untuk kembali.'],
  ['Curso','Hiragana','Katakana','Kanji N5','Kanji N4','Escucha y elige el carácter que falta.','Elige el carácter que corresponde a la pista de la roca.','Prueba con otro carácter.','Escucha y elige el carácter correcto para romper el muro.','Conoce tu primer carácter','Guardar y salir','Partida guardada. Elige Continuar para volver.'],
  ['コース','ひらがな','カタカナ','漢字 N5','漢字 N4','おとを きいて、あう もじを えらぼう。','いわの ヒントに あう もじを えらぼう。','ちがう もじを えらんでみよう。','おとを きいて、あう もじで かべを こわそう。','はじめての もじ','セーブして おわる','セーブしたよ。「つづきから」で もどれるよ。'],
];
const courseKeys = ['course','hiragana','katakana','n5','n4','courseChoose','courseRock','courseRetry','courseWall','courseLearn','saveExit','savedExit'];
languages.forEach(([code], index) => {
  for (const [i, key] of courseKeys.entries()) copy[code][key] = courseStrings[index][i];
});

const characterRock = ['Character rock','Đá ký tự','หินตัวอักษร','Batu aksara','Batu karakter','Roca de caracteres','もじの いわ'];
languages.forEach(([code], index) => { copy[code].courseRockTitle = characterRock[index]; });

const rankingStrings = [
  ['TOP 3 ADVENTURERS', 'HIGH SCORE RANKING', 'Ranking', 'Continue adventure', 'Close', 'YOUR BEST', 'No scores recorded yet.', 'Stage'],
  ['TOP 3 NHÀ THÁM HIỂM', 'KỶ LỤC ĐIỂM CAO', 'Xếp hạng', 'Tiếp tục thám hiểm', 'Đóng', 'KỶ LỤC CỦA BẠN', 'Chưa có điểm nào.', 'Màn'],
  ['3 อันดับนักผจญภัยยอดเยี่ยม', 'คะแนนสูงสุดในดันเจี้ยน', 'อันดับ', 'ผจญภัยต่อ', 'ปิด', 'สถิติของคุณ', 'ยังไม่มีบันทึกคะแนน', 'ด่าน'],
  ['TOP 3 PENGEMBARA', 'SKOR TERTINGGI DUNGEON', 'Kedudukan', 'Teruskan pengembaraan', 'Tutup', 'REKOD ANDA', 'Tiada rekod skor lagi.', 'Peringkat'],
  ['TOP 3 PETUALANG', 'SKOR TERTINGGI DUNGEON', 'Peringkat', 'Lanjutkan petualangan', 'Tutup', 'REKOR TERBAIKMU', 'Belum ada skor tercatat.', 'Tahap'],
  ['TOP 3 AVENTUREROS', 'RÉCORDS DE MAZMORRA', 'Clasificación', 'Continuar aventura', 'Cerrar', 'TU MEJOR RÉCORD', 'Sin puntuaciones registradas.', 'Nivel'],
  ['トップ3 ぼうけんしゃ', 'ハイスコア ランキング', 'ランキング', 'ぼうけんへ進む', 'とじる', 'あなたの さいこうきろく', 'まだ きろくが ありません。', 'ステージ'],
];
const rankingKeys = ['top3Title', 'top3Sub', 'rankingBtn', 'rankingClose', 'closeBtn', 'myBestLabel', 'noRecord', 'stageWord'];
languages.forEach(([code], index) => {
  for (const [i, key] of rankingKeys.entries()) copy[code][key] = rankingStrings[index][i];
});

