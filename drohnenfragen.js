/* LearningSpace – Fragen des Besuchers aus dem Turbolift (drohne.js), alle rund um „Widerstand“, dazu Wortwitze (X). Vom Nutzer redigiert und freigegeben am 26.12.2026.
   Je Zeile: Nummer (bleibt, auch wenn Fragen wegfallen: danach merkt sich das Spiel, was schon dran war), Frage, richtige Antwort, drei falsche, Antwort der Drohne danach. */
'use strict';
const DFRAGEN=[
 /* Elektrischer Widerstand */
 ["A1","Ist Widerstand zwecklos?","Nein, er ist Spannung geteilt durch Stromstärke","Ja, immer","Nein, er ist Stromstärke geteilt durch Spannung","Nur im Weltall","R = U : I. Widerstand ist nicht zwecklos. Er ist berechenbar."],
 ["A2","An einer Lampe liegen 12 Volt, es fließen 2 Ampere. Wie groß ist der Widerstand?","6 Ohm","24 Ohm","10 Ohm","14 Ohm","R = U : I = 12 V : 2 A = 6 Ω."],
 ["A3","Ein Heizgerät hängt an 230 Volt, es fließen 10 Ampere. Wie groß ist sein Widerstand?","23 Ohm","2.300 Ohm","240 Ohm","220 Ohm","R = 230 V : 10 A = 23 Ω."],
 ["A4","Durch einen Widerstand von 20 Ohm fließen 0,5 Ampere. Welche Spannung liegt an?","10 Volt","40 Volt","20,5 Volt","4 Volt","U = R · I = 20 Ω · 0,5 A = 10 V."],
 ["A5","Ein Widerstand hat 100 Ohm und liegt an 5 Volt. Welcher Strom fließt?","0,05 Ampere","20 Ampere","500 Ampere","0,5 Ampere","I = U : R = 5 V : 100 Ω = 0,05 A, also 50 Milliampere."],
 ["A6","Der Widerstand bleibt gleich, die Spannung wird verdoppelt. Was macht der Strom?","Er verdoppelt sich","Er halbiert sich","Er bleibt gleich","Er vervierfacht sich","Das ist das Ohmsche Gesetz: Strom und Spannung wachsen im gleichen Verhältnis."],
 ["A7","100 Ohm und 200 Ohm liegen hintereinander in einer Reihe. Wie groß ist der Widerstand zusammen?","300 Ohm","100 Ohm","150 Ohm","20.000 Ohm","In Reihe werden Widerstände zusammengezählt."],
 ["A8","Zwei Widerstände mit je 100 Ohm liegen nebeneinander (parallel). Wie groß ist der Widerstand zusammen?","50 Ohm","200 Ohm","100 Ohm","10.000 Ohm","Zwei Wege statt einem: Der Strom kommt leichter durch, der Widerstand halbiert sich."],
 ["A9","Welches Metall leistet dem Strom am wenigsten Widerstand?","Silber","Eisen","Gold","Kupfer","Silber leitet am besten, knapp vor Kupfer. Kabel sind trotzdem aus Kupfer: Es ist viel billiger."],
 ["A10","Wie groß ist der elektrische Widerstand eines Supraleiters?","Null","Unendlich","Genau 1 Ohm","So groß wie der von Kupfer","Hier ist Widerstand wirklich zwecklos: Es gibt keinen. Dafür muss der Stoff sehr kalt sein."],
 ["A11","Warum glühen die Drähte im Toaster?","Ihr Widerstand verwandelt Strom in Wärme","Sie bestehen aus Lava","Das Brot heizt sie auf","Sie schämen sich","Ohne Widerstand kein Toast."],
 ["A12","Welchen Beruf hatte Georg Simon Ohm, als er sein Gesetz fand?","Lehrer","Elektriker","Kapitän","Bäcker","Er unterrichtete in Köln Mathematik und Physik. Sein Gesetz veröffentlichte er 1826 und 1827."],
 /* Widerstandsfähige Stoffe */
 ["B1","Welcher Stoff aus der Natur widersteht dem Zerkratzen am besten?","Diamant","Granit","Glas","Eisen","Diamant ist das härteste Mineral. Er besteht aus Kohlenstoff, wie die Mine im Bleistift."],
 ["B2","Was macht Edelstahl widerstandsfähig gegen Rost?","Chrom","Zucker","Farbe","Blei","Chrom bildet an der Luft eine hauchdünne Schutzschicht. Wird sie zerkratzt, wächst sie nach."],
 ["B3","Welches Metall widersteht der Hitze am längsten, bevor es schmilzt?","Wolfram","Gold","Eisen","Aluminium","Wolfram schmilzt erst bei rund 3.400 Grad."],
 ["B4","Welche Säure greift sogar Glas an?","Flusssäure","Zitronensäure","Essigsäure","Salzsäure","Deshalb bewahrt man sie in Kunststoffflaschen auf. Sie ist sehr gefährlich."],
 ["B5","Was hält bei gleichem Gewicht mehr Zug aus als Stahl?","Spinnenseide","Spaghetti","Wolle","Papier","Ein Spinnenfaden ist fein und zugleich dehnbar. Wir haben ihn für unsere Kabel vorgemerkt."],
 /* Luft- und Strömungswiderstand */
 ["C1","Warum darf ein Borg-Schiff ein Würfel sein?","Im Weltall gibt es keine Luft, also keinen Luftwiderstand","Würfel sind am windschnittigsten","Der Würfel war im Angebot","Damit man es besser stapeln kann","Im leeren Raum ist die Form egal. Widerstand ist dort nicht zwecklos, sondern abwesend."],
 ["C2","Du fährst doppelt so schnell Rad. Wie ändert sich der Luftwiderstand?","Er wird viermal so groß","Er wird doppelt so groß","Er bleibt gleich","Er halbiert sich","Er wächst mit dem Quadrat der Geschwindigkeit: 2 · 2 = 4."],
 ["C3","Welche Form hat den kleinsten Luftwiderstand?","Tropfenform","Würfel","Kugel","Flache Scheibe","Vorne rund, hinten spitz: So strömt die Luft glatt vorbei."],
 ["C4","Auf dem Mond ließ ein Astronaut Hammer und Feder gleichzeitig fallen. Was kam zuerst an?","Beide gleichzeitig","Der Hammer","Die Feder","Keines, beide schwebten davon","Ohne Luft fällt alles gleich schnell. Gezeigt hat das 1971 David Scott von Apollo 15."],
 ["C5","Warum wird ein Fallschirmspringer irgendwann nicht mehr schneller?","Der Luftwiderstand ist so groß wie sein Gewicht","Die Schwerkraft hört auf","Er bekommt Angst","Die Luft wird nach unten hin dünner","Beide Kräfte heben sich auf, das Tempo bleibt gleich. Ohne offenen Schirm sind das rund 200 Kilometer pro Stunde."],
 ["C6","Womit verringert ein Hai seinen Widerstand im Wasser?","Mit winzigen Rillen auf der Haut","Mit Seife","Mit langen Haaren","Er schwimmt rückwärts","Die Rillen beruhigen das Wasser an der Haut. Ingenieure haben das für Flugzeuge nachgebaut."],
 /* Résistance */
 ["D1","Gegen wen kämpfte die Résistance im Zweiten Weltkrieg?","Gegen die deutschen Besatzer","Gegen die Römer","Gegen England","Gegen Napoleon","„Résistance“ ist das französische Wort für Widerstand. Deutschland besetzte Frankreich von 1940 bis 1944."],
 ["D2","Wer rief 1940 aus London die Franzosen zum Widerstand auf?","Charles de Gaulle","Napoleon","Winston Churchill","Ludwig XIV.","Am 18. Juni 1940 sprach de Gaulle im Radio der BBC."],
 ["D3","Wer vereinte 1943 die zerstrittenen Gruppen der Résistance?","Jean Moulin","Asterix","Claude Monet","Victor Hugo","Er wurde kurz darauf verhaftet und starb an der Folter. Verraten hat er nichts."],
 ["D4","Welches Zeichen benutzte das Freie Frankreich?","Das Lothringer Kreuz","Den Eiffelturm","Den Hahn","Die Lilie","Ein Kreuz mit zwei Querbalken."],
 ["D5","Womit kündigte die BBC der Résistance die Landung in der Normandie an?","Mit Versen aus einem Gedicht","Mit einer Rakete","Mit einer Brieftaube","Mit einem Fußballergebnis","Es waren Zeilen von Paul Verlaine über die langen Seufzer der Herbstgeigen."],
 /* Jeanne d’Arc */
 ["E1","Welche Stadt befreite Jeanne d’Arc 1429 von der englischen Belagerung?","Orléans","Paris","London","Marseille","Deshalb heißt sie auch die Jungfrau von Orléans."],
 ["E2","In welchem Krieg kämpfte Jeanne d’Arc gegen die Engländer?","Im Hundertjährigen Krieg","Im Dreißigjährigen Krieg","Im Siebenjährigen Krieg","Im Krieg der Sterne","Er dauerte sogar 116 Jahre, von 1337 bis 1453."],
 ["E3","Wen führte Jeanne d’Arc zur Krönung nach Reims?","Karl VII.","Ludwig XII.","Ludwig XIV.","Karl der Kahle","Reims lag mitten im Gebiet der Gegner. Sie brachte ihn trotzdem hin."],
 ["E4","Was geschah mit Jeanne d’Arc fast 500 Jahre nach ihrem Tod?","Sie wurde heiliggesprochen","Sie wurde Königin","Sie bekam den Nobelpreis","Sie wurde vergessen","1431 wurde sie in Rouen verbrannt, 1920 heiliggesprochen."],
 /* Unabhängigkeitskrieg der USA */
 ["F1","Was warfen die Kolonisten 1773 im Hafen von Boston aus Protest ins Wasser?","Tee","Kaffee","Den Gouverneur","Gold","Die Boston Tea Party: 342 Kisten Tee. Danach schmeckte der Hafen nicht besser."],
 ["F2","Wann erklärten die USA ihre Unabhängigkeit von Großbritannien?","1776","1492","1789","1918","Am 4. Juli 1776. Er ist bis heute Nationalfeiertag."],
 ["F3","Was hieß der Ruf „No taxation without representation“?","Keine Steuern ohne Mitsprache","Kein Taxi ohne Fahrer","Kein Tee ohne Zucker","Keine Gesetze ohne König","Die Kolonien sollten Steuern zahlen, hatten im Londoner Parlament aber keine Stimme."],
 ["F4","Wer führte die Armee der Kolonisten gegen die Briten?","George Washington","Abraham Lincoln","Napoleon","James T. Kirk","Danach wurde er der erste Präsident der USA."],
 ["F5","Welches Land half den Amerikanern entscheidend gegen die Briten?","Frankreich","Preußen","Russland","Schweden","Frankreich schickte Geld, Soldaten und Schiffe. 1783 erkannte Großbritannien die USA an."],
 /* Neues Testament */
 ["G1","Wer sagte: „Man muss Gott mehr gehorchen als den Menschen“?","Petrus und die Apostel","Pontius Pilatus","König Herodes","Kaiser Augustus","Apostelgeschichte 5,29. Der Hohe Rat hatte ihnen das Predigen verboten."],
 ["G2","Was soll man laut Bergpredigt tun, wenn man auf die rechte Wange geschlagen wird?","Die andere auch hinhalten","Zurückschlagen","Weglaufen","Einen Anwalt rufen","Matthäus 5,39. Viele sehen darin Widerstand ohne Gewalt."],
 ["G3","Womit soll man laut Paulus das Böse überwinden?","Mit Gutem","Mit Feuer","Mit Schweigen","Mit einem Phaser","Römer 12,21: „Lass dich nicht vom Bösen überwinden, sondern überwinde das Böse mit Gutem.“"],
 ["G4","Was passiert laut Jakobusbrief, wenn man dem Teufel widersteht?","Er flieht","Er lacht","Er wird stärker","Er stellt eine Rechnung","Jakobus 4,7: „Widersteht dem Teufel, so flieht er von euch.“ Dieser Widerstand ist nicht zwecklos."],
 ["G5","Wessen Tische stieß Jesus im Tempel um?","Die der Geldwechsler","Die der Jünger","Die der Fischer","Die der Römer","Matthäus 21,12. Er wollte den Tempel als Haus des Gebets, nicht als Markt."],
 /* Widerstand anderswo */
 ["H1","Wie leistete die Weiße Rose Widerstand gegen die Nationalsozialisten?","Mit Flugblättern","Mit Rosen","Mit Panzern","Mit einem Streik","Zu ihr gehörten Hans und Sophie Scholl in München. Beide wurden 1943 hingerichtet."],
 ["H2","Womit begann 1955 der Protest von Rosa Parks?","Sie blieb im Bus sitzen","Sie besetzte einen Bahnhof","Sie hörte auf zu essen","Sie schrieb ein Buch","Sie sollte in Montgomery ihren Platz einem Weißen überlassen und tat es nicht."],
 ["H3","Was holte Gandhi 1930 aus Protest gegen die Briten am Meer?","Salz","Fische","Sand","Perlen","Salz selbst zu gewinnen war verboten. Tausende gingen mit, ganz ohne Gewalt."],
 /* Borg-Witze */
 ["X1","Kannst du mir einen Phaser borgen?","Morgen","Ja","Nein","Vielleicht","Morgen, morgen, nur nicht heute, sagen alle Borg-Leute."],
 ["X2","Welche schwedische Stadt haben wir bereits assimiliert?","Göteborg","Stockholm","Malmö","Uppsala","Der Name war schon angepasst."],
 ["X3","Welcher Borg gewann fünfmal hintereinander in Wimbledon?","Björn Borg","Locutus von Borg","Ein Borg-Kubus","Boris Borg","Von 1976 bis 1980. Widerstand war zwecklos."],
 ["X4","Was isst ein Borg im Schnellimbiss?","Einen Cheeseborger","Pommes","Salat","Den Koch","Mit extra Kollektiv-Soße."],
 ["X5","Was sagt ein Borg, wenn er aufsteht?","Guten Borgen!","Gute Nacht!","Fünf Minuten noch!","Wo ist mein Kaffee?","Wir haben gut regeneriert."],
 ["X7","Ergänze das Sprichwort: „Borgen macht …“","Sorgen","Spaß","Muskeln","Assimilation","Deshalb borgen wir nicht. Wir behalten."],
 ["X8","Was heißt es, etwas „auf Borg“ zu kaufen?","Man bezahlt später","Man bezahlt mit einem Borg","Man kauft es im Weltall","Man bekommt es geschenkt","Auf Borg heißt auf Kredit. Wir nehmen auch Raten."],
 ["X9","In welchem Stück heißt es: „Kein Borger sei und auch Verleiher nicht“?","Hamlet","Romeo und Julia","Faust","Der kleine Drache","Polonius sagt es zu seinem Sohn. Shakespeare kannte uns offenbar."],
 ["X10","Ein Borg, zwei …?","Borg","Borge","Borgs","Bürger","Wir sind immer viele. Eine Mehrzahl ist überflüssig."],
 ["X11","Du leihst einem Borg ein Buch. Wie bekommst du es zurück?","Gar nicht, es gehört jetzt zum Kollektiv","Pünktlich","Mit Eselsohren","Auf Schwedisch","Wir borgen nicht. Wir fügen hinzu."],
 ["X12","Ein gesunkenes Schiff wird aus dem Meer geholt. Was wurde es?","Geborgen","Geborgt","Gebügelt","Gebacken","Bergen, barg, geborgen. Mit Borgen hat das nichts zu tun, klingt aber gut."],
 ["X13","Wo versteckt sich eine Drohne?","Im Verborgenen","Unter dem Teppich","Im Kühlschrank","Hinter dem Captain","Ver-borg-en. Du hättest uns sehen können."],
 ["X14","Was bedeutet das seltene deutsche Wort „der Borg“ in der Landwirtschaft?","Ein kastriertes Schwein","Eine Mistgabel","Ein junger Hahn","Ein alter Traktor","Diese Information wird aus dem Kollektiv gelöscht."],
];
