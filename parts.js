// Gruppen und Kurztexte zu den Bauteilen (Schlüssel = Teilename im GLB)
export const GROUPS={K:'Karosserie',I:'Innenraum',A:'Antrieb',F:'Fahrwerk',C:'Chassis'};
export const FACTS={
'Dach':'Geklebte Dachhaut. Trägt die Spannung zwischen Front- und Heckscheibe.',
'Motorhaube':'Kohlefaserhaube mit den vier Auslässen für die Motorabwärme, in der Mitte gewölbt über dem V12.',
'Heckdeckel':'Kofferraumdeckel aus Kohlefaser mit angeformter Abrisskante und dritter Bremsleuchte.',
'Kotflügel vorn':'Vorderer Kotflügel aus Kohlefaser, ausgeschnitten für Scheinwerfer, Radlauf und Seitenkieme.',
'Seitenwand hinten':'Hinteres Seitenteil mit der breiten Schulter über dem Hinterrad.',
'Tür':'Rahmenlose Tür mit bündigem Griff. Schwenkt beim Öffnen leicht nach oben.',
'Seitenschweller':'Ausgestellter Schweller, führt die Luft am Hinterrad vorbei.',
'Frontschürze':'Stoßfängerverkleidung mit großem unterem Einlass und den seitlichen Bremsluftöffnungen.',
'Frontsplitter':'Kohlefaserlippe unter der Schürze, verringert den Auftrieb an der Vorderachse.',
'Heckschürze':'Hintere Verkleidung mit Kennzeichenmulde. Die Unterkante zieht zum Diffusor hoch.',
'Heckdiffusor':'Kohlefaserdiffusor mit Finnen. Beschleunigt die Luft unter dem Heck und erzeugt Abtrieb.',
'Kühlergrill':'Querstreben im typischen, breit gezogenen Grillrahmen, dahinter der Hauptkühler.',
'Lufteinlass-Gitter':'Wabengitter in den unteren Einlässen.',
'Kennzeichen vorn':'Schild mit der Aufschrift FUZZY, 520 × 110 mm.',
'Kennzeichen hinten':'Schild mit der Aufschrift FUZZY in der Mulde zwischen den Leuchten.',
'Scheinwerfer':'Projektionsscheinwerfer für Abblend- und Fernlicht, innen der Blinker.',
'Rückleuchte':'Leuchtenband mit LED-Reihen, zieht sich um die Fahrzeugecke.',
'Außenspiegel':'Schlanker Spiegel auf einem Arm am Fensterdreieck.',
'Seitenkieme mit Zierstab':'Entlüftet den vorderen Radkasten. Der Zierstab läuft bis in die Tür.',
'Fensterzierleiste':'Blanke Einfassung der Seitenfenster.',
'Frontscheibe':'Verbundglasscheibe, tragend verklebt.','Heckscheibe':'Heckscheibe mit schwarzem Klebeband, tragend verklebt.','Seitenscheiben':'Tür- und hintere Seitenscheibe mit schmalem Steg an der B-Säule.',
'Scheibenwischer':'Zwei gleichlaufende Wischer.','Windlauf und Wischer':'Abdeckung unter der Frontscheibe, Lufteinlass für die Klimaanlage.',
'Rohkarosserie':'Tragstruktur unter der Außenhaut mit Säulen, Dachrahmen und Türöffnungen.',
'Sitze vorn':'Sportsitze mit hohen Wangen, Leder mit abgesetzten Nähten.','Rücksitze':'Zwei Notsitze, beim DBS auf Wunsch lieferbar.',
'Armaturenbrett':'Instrumententräger mit Rundinstrumenten. Der Drehzahlmesser läuft gegen den Uhrzeigersinn.',
'Lenkrad':'Dreispeichenlenkrad, Linkslenker.','Mittelkonsole':'Konsole mit Schalthebel und der abfallenden Schalterleiste.','Pedalerie':'Drei Pedale für das Sechsgang-Schaltgetriebe.',
'Türverkleidung':'Innenverkleidung mit Zuziehgriff und Armauflage.','Seitenverkleidung hinten':'Innenverkleidung neben den Rücksitzen.','Dachhimmel':'Mit Alcantara bezogener Himmel.','Innenspiegel':'Innenspiegel an der Frontscheibe.',
'Teppich':'Bodenbelag der Kabine.','Hutablage':'Ablage zwischen Rücksitzen und Heckscheibe.','Kofferraumwanne':'Kofferraum über der Hinterachse.','Sicherheitsgurte':'Dreipunktgurte der Vordersitze.',
'V12-Motor':'60°-V12 mit 5935 cm³ und 48 Ventilen. 380 kW (517 PS) bei 6500/min, 570 Nm bei 5750/min.',
'Ansauganlage':'Sammelsaugrohr mit zwölf Saugarmen auf dem V-Raum.','Motorraumverkleidung':'Schwarze Abdeckungen rund um den Motor und die Dämmmatte an der Spritzwand.','Behälter und Leitungen':'Ausgleichsbehälter, Bremskraftverstärker, Sicherungskasten, Kabelbäume und Klimaleitungen.','Abgaskrümmer':'Fächerkrümmer, je sechs Rohre pro Zylinderbank.',
'Kühler':'Hauptkühler mit zwei Lüftern hinter dem Grill.','Torque Tube mit Kardanwelle':'Starres Rohr zwischen Motor und Getriebe. Innen läuft eine Kardanwelle aus Kohlefaser.',
'Transaxle-Getriebe':'Sechsganggetriebe mit Hinterachsdifferenzial in einem Block. Sitzt hinten und bringt Gewicht auf die Hinterachse.',
'Antriebswellen':'Übertragen das Drehmoment vom Differenzial auf die Hinterräder.','Abgasanlage':'Zweiflutige Edelstahlanlage mit Endschalldämpfer und zwei ovalen Endrohren.','Kraftstofftank':'80-Liter-Tank vor der Hinterachse, geschützt zwischen den Längsträgern.',
'VH-Aluminiumchassis':'Verklebte Struktur aus Aluminium-Strangpressprofilen, die Basis des ganzen Autos.','Aufprallträger vorn':'Querträger, der Aufprallenergie in die Längsträger leitet.','Aufprallträger hinten':'Hinterer Querträger hinter der Schürze.',
'Unterboden':'Glatte Verkleidung für ruhige Luft unter dem Auto.','Radhausschalen':'Schalen gegen Wasser und Steinschlag.','Hilfsrahmen':'Aufnahme für Querlenker und Aggregate.','Domstrebe':'Verbindet die vorderen Federbeindome und versteift den Vorderwagen.',
'Radaufhängung vorn':'Doppelquerlenker aus Aluminium mit Feder-Dämpfer-Bein und adaptivem Dämpfer.','Radaufhängung hinten':'Doppelquerlenker hinten mit Feder-Dämpfer-Bein.',
'Bremsscheibe vorn':'Gelochte, belüftete Karbon-Keramik-Scheibe, 398 mm.','Bremsscheibe hinten':'Gelochte, belüftete Karbon-Keramik-Scheibe, 360 mm.','Bremssattel vorn':'Sechskolben-Festsattel.','Bremssattel hinten':'Vierkolben-Festsattel.',
'Felge vorn':'20-Zoll-Leichtmetallfelge, 8,5 J, zehn Doppelspeichen.','Felge hinten':'20-Zoll-Leichtmetallfelge, 11 J, zehn Doppelspeichen.','Reifen vorn':'245/35 ZR 20.','Reifen hinten':'295/30 ZR 20.'};
// Zahl und Einheit bleiben in einer Zeile
export const fest=t=>t.replace(/(\d) (?=(?:kW|PS|Nm|cm³|mm|J|Ventilen|%|MB)(?![\wäöüß]))/g,'$1\u00a0').replace(/(\d) × (?=\d)/g,'$1\u00a0×\u00a0').replace(/ZR (?=\d)/g,'ZR\u00a0');
for(const k in FACTS)FACTS[k]=fest(FACTS[k]);

// Antippen in 3D: diese Teile öffnen sich groß im Bereich Technik
export const OEFFNEN={'V12-Motor':'motor','Ansauganlage':'motor','Abgaskrümmer':'motor','Transaxle-Getriebe':'getriebe','Torque Tube mit Kardanwelle':'antriebsstrang','Antriebswellen':'antriebsstrang','Pedalerie':'pedale'};
