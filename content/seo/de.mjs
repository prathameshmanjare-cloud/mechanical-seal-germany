// German pages (/de/). `en` is the page id of the English counterpart (hreflang pair).
// Blocks as in guides.mjs, plus `links: [[url, text]]`. Facts about the company come from the client package.
const SHOP = 'Zum Artikelkatalog (englisch)'
export const DE_PAGES = [
  {
    url: '/de/', en: 'P001', nav: 'Start', photo: '/img/seals/photo/shop.webp', cta: SHOP,
    title: 'Gleitringdichtungen für Pumpen: Ersatz nach OEM-Nr. & Maß', h1: 'Gleitringdichtungen für Pumpen und Anlagen',
    description: 'Gleitringdichtungen nach OEM-Nummer, Pumpentyp, Baureihe oder Wellendurchmesser finden. 38.881 Artikel und technische Beratung aus Leverkusen.',
    lead: '38.881 Gleitringdichtungen und Ersatzteile. Suchen Sie nach der Nummer auf der alten Dichtung, nach dem Pumpentyp oder nach dem Wellendurchmesser.',
    blocks: [
      { h: 'Nach Bauart', links: [['/de/gleitringdichtungen/mit-feder/', 'Mit Feder'], ['/de/gleitringdichtungen/balg/', 'Balgdichtungen'], ['/de/gleitringdichtungen/cartridge/', 'Cartridge'], ['/de/gleitringdichtungen/hygienisch/', 'Hygienisch'], ['/de/gleitringdichtungen/sonderausfuehrungen/', 'Sonderausführungen'], ['/de/gleitringdichtungen/gegenringe/', 'Gegenringe'], ['/de/gleitringdichtungen/ersatzteile/', 'Ersatzteile']] },
      { h: 'So finden Sie die passende Dichtung', ul: ['Nummer auf der alten Dichtung oder dem Typenschild der Pumpe ablesen.', 'Ohne Nummer: Wellendurchmesser, Einbaulänge und Gegenring messen.', 'Medium, Temperatur und Druck an der Dichtung notieren.', 'Bei Unsicherheit ein Foto oder eine Zeichnung an uns senden.'] },
      { h: 'Was wir vor dem Angebot prüfen', p: ['Zwei Dichtungen können dieselbe Nummer tragen und sich trotzdem in Ausführung, Maß oder Werkstoff unterscheiden. Wir vergleichen deshalb Wellen- und Gehäusemaße, Gegenring, Gleitpaarung und Elastomer mit den Artikeldaten. Druck, Temperatur, Drehzahl und Medium entscheiden, ob der Ersatz passt oder eine geänderte Ausführung sinnvoller ist.'] },
      { h: 'Gut zu wissen', links: [['/de/wissen/funktion/', 'Was ist eine Gleitringdichtung?'], ['/de/wissen/werkstoffe/', 'Werkstoffe und Gleitpaarungen'], ['/de/wissen/schadensbilder/', 'Schadensbilder und Ursachen']] },
    ],
  },
  {
    url: '/de/gleitringdichtungen/', en: 'P002', nav: 'Gleitringdichtungen', photo: '/img/seals/photo/shop.webp', cta: SHOP,
    title: 'Gleitringdichtungen: alle Bauarten und Größen', h1: 'Gleitringdichtungen nach Bauart',
    description: 'Gleitringdichtungen mit Feder oder Balg, als Cartridge oder in hygienischer Ausführung, dazu Gegenringe und Ersatzteile. Bauarten im Vergleich.',
    lead: 'Feder, Balg oder Cartridge: Die Bauart bestimmt, wie die Gleitflächen geschlossen werden und wie die Dichtung eingebaut wird.',
    blocks: [
      { h: 'Bauarten im Vergleich', table: [['Bauart', 'Merkmal', 'Typischer Einsatz'], ['Mit Feder', 'Eine oder mehrere Federn schließen die Gleitflächen', 'Wasser-, Prozess- und Industriepumpen'], ['Balgdichtung', 'Balg aus Gummi, Metall oder PTFE statt gleitendem O-Ring', 'Ablagerungen, höhere Temperatur, Chemie'], ['Cartridge', 'Voreingestellte Einheit mit Hülse und Deckel', 'Prozesspumpen, schneller Wechsel'], ['Hygienisch', 'Glatte, gut zu reinigende Form', 'Lebensmittel, Getränke, Pharma'], ['Geteilt', 'Ringe in Hälften, Einbau ohne Demontage der Welle', 'Große Wellen, Rührwerke']] },
      { h: 'Alle Kategorien', links: [['/de/gleitringdichtungen/mit-feder/', 'Mit Feder'], ['/de/gleitringdichtungen/balg/', 'Balgdichtungen'], ['/de/gleitringdichtungen/cartridge/', 'Cartridge'], ['/de/gleitringdichtungen/hygienisch/', 'Hygienisch'], ['/de/gleitringdichtungen/sonderausfuehrungen/', 'Sonderausführungen'], ['/de/gleitringdichtungen/gegenringe/', 'Gegenringe'], ['/de/gleitringdichtungen/ersatzteile/', 'Ersatzteile']] },
      { h: 'Entlastet oder nicht entlastet?', p: ['Bei einer nicht entlasteten Dichtung drückt das Medium mit voller Fläche auf den Gleitring. Bei höherem Druck steigen Reibung und Wärme. Eine entlastete Dichtung hat eine Stufe in Welle, Hülse oder Gleitring und senkt so die Belastung der Gleitflächen.'] },
    ],
  },
  {
    url: '/de/gleitringdichtungen/mit-feder/', en: 'P003', photo: '/img/seals/photo/spring_group.webp', cta: SHOP,
    title: 'Gleitringdichtungen mit Feder: Einzel-, Mehrfach-, Wellfeder', h1: 'Gleitringdichtungen mit Feder',
    description: 'Gleitringdichtungen mit Einzelfeder, Mehrfachfeder, Kegelfeder, Zylinderfeder oder Wellfeder: Unterschiede, Vorteile und Auswahl nach Einsatz.',
    lead: 'Die Feder hält die Gleitflächen auch im Stillstand geschlossen und gleicht Verschleiß und kleine Wellenbewegungen aus.',
    blocks: [
      { h: 'Federarten', table: [['Feder', 'Vorteil', 'Zu beachten'], ['Einzelfeder', 'Robust, große Windungsabstände, wenig anfällig für Ablagerungen', 'Braucht mehr axialen Bauraum'], ['Mehrfachfeder', 'Kurze Bauform, gleichmäßige Anpressung', 'Kleine Federn müssen sauber bleiben'], ['Kegelfeder', 'Kann bei manchen Bauarten das Drehmoment übertragen', 'Oft abhängig von der Drehrichtung'], ['Zylinderfeder', 'Einfacher Aufbau, weit verbreitet', 'Mitnahme je nach Bauart getrennt'], ['Wellfeder', 'Sehr kurze Einbaulänge', 'Federkennlinie je Ausführung prüfen']] },
      { h: 'Drehrichtung prüfen', p: ['Kegelfedern gibt es rechts- und linksgewickelt. Die falsche Wicklung öffnet sich im Lauf, die Dichtung dreht auf der Welle durch und wird undicht. Drehrichtung der Pumpe deshalb vor der Bestellung notieren.'] },
      { h: 'Diese Angaben brauchen wir', ul: ['Wellendurchmesser an der Dichtung', 'Einbaulänge', 'Außendurchmesser und Bauform des Gegenrings', 'Drehrichtung und Drehzahl', 'Medium, Temperatur, Druck'] },
    ],
  },
  {
    url: '/de/gleitringdichtungen/balg/', en: 'P009', photo: '/img/seals/photo/bellows_group.webp', cta: SHOP,
    title: 'Balg-Gleitringdichtungen: Gummibalg, Metallbalg, PTFE', h1: 'Balg-Gleitringdichtungen',
    description: 'Gummibalg, Metallfaltenbalg oder PTFE-Balg: Welche Balg-Gleitringdichtung passt zu Medium und Temperatur? Unterschiede, Einsatz und Auswahl.',
    lead: 'Ein Balg gleicht Bewegungen aus und dichtet zugleich zur Welle ab. Ein gleitender O-Ring, der festsetzen kann, entfällt bei vielen Ausführungen.',
    blocks: [
      { h: 'Drei Balgarten', table: [['Balg', 'Stärke', 'Grenze'], ['Gummibalg (Elastomerbalg)', 'Wirtschaftlich, verträgt Wellenbewegung gut', 'Medium und Temperatur begrenzen den Gummi'], ['Metallfaltenbalg', 'Feder und Abdichtung in einem, für höhere Temperaturen', 'Schwingungen und Korrosion beachten'], ['PTFE-Balg', 'Hohe chemische Beständigkeit', 'Druck und Temperatur begrenzt']] },
      { h: 'Gummi richtig wählen', p: ['NBR eignet sich meist für Wasser und Mineralöl, EPDM für Heißwasser und viele Reinigungsmittel, FKM für Öle, Kraftstoffe und viele Chemikalien. EPDM verträgt kein Mineralöl, auch nicht als Montagefett.'] },
      { h: 'Warum Balgdichtungen ausfallen', ul: ['Gummi quillt oder verhärtet, weil es nicht zum Medium passt.', 'Der Balg rutscht auf der Welle, weil Maß oder Oberfläche nicht stimmen.', 'Metallbalg reißt durch Schwingungen oder Trockenlauf.'] },
    ],
  },
  {
    url: '/de/gleitringdichtungen/cartridge/', en: 'P014', photo: '/img/seals/photo/cartridge.webp', cta: SHOP,
    title: 'Cartridge-Gleitringdichtungen: einfach, doppelt, geteilt', h1: 'Cartridge-Gleitringdichtungen',
    description: 'Cartridge-Gleitringdichtungen (Patronendichtungen) kommen voreingestellt mit Hülse und Deckel. Einfach, doppelt, Tandem oder geteilt im Vergleich.',
    lead: 'Cartridge- oder Patronendichtungen werden als fertige Einheit geliefert. Das spart Einstellarbeit, die Maße der Pumpe müssen trotzdem stimmen.',
    blocks: [
      { h: 'Ausführungen', table: [['Ausführung', 'Aufbau', 'Wann sinnvoll'], ['Einfach', 'Ein Gleitflächenpaar', 'Saubere Medien, bei denen geringe Leckage zulässig ist'], ['Doppelt', 'Zwei Paare mit Sperrflüssigkeit', 'Gefährliche oder schlecht schmierende Medien'], ['Tandem', 'Zwei Paare hintereinander', 'Zusätzliche Sicherheit durch die zweite Stufe'], ['Geteilt', 'Bauteile in Hälften', 'Wenn Antrieb oder Kupplung nicht ausgebaut werden sollen']] },
      { h: 'Vor dem Einbau messen', ul: ['Wellendurchmesser und Rundlauf', 'Bohrung und Tiefe des Dichtungsraums', 'Lochkreis und Bolzen des Deckels', 'Abstand bis zum ersten Hindernis, etwa zum Lagergehäuse', 'Lage der Spülanschlüsse'] },
      { h: 'Montagelaschen nicht vergessen', p: ['Die Laschen halten die Einheit auf dem richtigen Maß. Erst Deckel anziehen, dann Gewindestifte, danach die Laschen lösen und die Welle von Hand drehen.'] },
    ],
  },
  {
    url: '/de/gleitringdichtungen/hygienisch/', en: 'P019', photo: '/img/seals/photo/hygienic.webp', cta: SHOP,
    title: 'Hygienische Gleitringdichtungen für Lebensmittel & Pharma', h1: 'Hygienische Gleitringdichtungen',
    description: 'Gleitringdichtungen für Lebensmittel-, Getränke- und Pharmapumpen: gut zu reinigende Bauform, passende Werkstoffe und wichtige Fragen zur Auswahl.',
    lead: 'In hygienischen Pumpen zählt neben der Dichtheit auch, dass sich alles gut reinigen lässt und die Werkstoffe für das Produkt geeignet sind.',
    blocks: [
      { h: 'Worauf es ankommt', ul: ['Glatte Flächen ohne enge Spalte, in denen Produkt stehen bleibt', 'Feder außerhalb des Produkts oder gut spülbar', 'Elastomer beständig gegen Produkt, Reinigungsmittel und Dampf', 'Nachweise für die Werkstoffe, falls Ihr Prozess sie verlangt'] },
      { h: 'Reinigung mitdenken', p: ['Viele Dichtungen fallen nicht im Betrieb aus, sondern durch Reinigung und Sterilisation. Nennen Sie uns deshalb auch Reinigungsmittel, Konzentration, Temperatur und Dauer.'] },
      { h: 'Nachweise anfragen', p: ['Ob Konformitätserklärungen verfügbar sind, hängt vom Artikel und vom Werkstoff ab. Schreiben Sie in der Anfrage, welchen Nachweis Sie brauchen.'] },
    ],
  },
  {
    url: '/de/gleitringdichtungen/sonderausfuehrungen/', en: 'P023', photo: '/img/seals/photo/cartridge_cutaway.webp', cta: SHOP,
    title: 'Sonder-Gleitringdichtungen nach Maß und Zeichnung', h1: 'Gleitringdichtungen in Sonderausführung',
    description: 'Gleitringdichtungen für hohen Druck, hohe Temperatur, Trockenlauf oder besondere Einbaumaße. So wird aus Muster oder Zeichnung eine passende Lösung.',
    lead: 'Wenn eine Standarddichtung nicht passt oder zu oft ausfällt, wird die Ausführung an Druck, Temperatur, Medium oder Einbauraum angepasst.',
    blocks: [
      { h: 'Typische Gründe', table: [['Problem', 'Möglicher Weg'], ['Hoher Druck', 'Entlastete Bauart, steifere Ringe'], ['Hohe Temperatur', 'Metallbalg, andere Nebendichtungen, Kühlung'], ['Trockenlauf', 'Passende Gleitpaarung oder doppelte Dichtung mit eigener Schmierung'], ['Feststoffe im Medium', 'Harte Gleitpaarung, Spülung, geschützte Feder'], ['Welle schwer ausbaubar', 'Geteilte Dichtung'], ['Original nicht mehr erhältlich', 'Nachbau nach Muster oder Zeichnung']] },
      { h: 'So läuft es ab', ul: ['Sie senden Zeichnung, Muster oder Maße und die Betriebsdaten.', 'Wir prüfen Einbauraum, Belastung und Werkstoffe.', 'Sie erhalten einen Vorschlag mit den offenen Punkten.', 'Nach Ihrer Freigabe folgt das Angebot.'] },
    ],
  },
  {
    url: '/de/gleitringdichtungen/gegenringe/', en: 'P029', photo: '/img/seals/photo/seats.webp', cta: SHOP,
    title: 'Gegenringe für Gleitringdichtungen: Bauformen & Maße', h1: 'Gegenringe für Gleitringdichtungen',
    description: 'Gegenringe (Stationärringe) mit O-Ring, Winkelmanschette, L-Form oder zum Einpressen: Bauformen erkennen, richtig messen und passend ersetzen.',
    lead: 'Der Gegenring sitzt fest im Gehäuse. Er muss zur Bohrung passen und mit dem rotierenden Gleitring eine geeignete Paarung bilden.',
    blocks: [
      { h: 'Bauformen erkennen', table: [['Bauform', 'Erkennungsmerkmal'], ['O-Ring-Gegenring', 'Nut mit O-Ring am Umfang'], ['Mit Winkelmanschette', 'Gummimanschette umfasst den Ring'], ['L-Form', 'Abgesetzter Querschnitt'], ['Zum Einpressen', 'Ring in einem Blechgehäuse']] },
      { h: 'Richtig messen', ul: ['Außendurchmesser des Rings und Bohrung im Gehäuse', 'Gesamthöhe und Höhe im Gehäuse', 'Innendurchmesser zur Welle', 'Nut für Verdrehsicherung, falls vorhanden'] },
      { h: 'Nur eine Seite tauschen?', p: ['Gleitring und Gegenring laufen aufeinander ein. Wird nur ein Ring ersetzt, trifft eine neue plane Fläche auf eine alte Laufspur. Deshalb werden in der Regel beide Ringe zusammen gewechselt.'] },
    ],
  },
  {
    url: '/de/gleitringdichtungen/ersatzteile/', en: 'P035', photo: '/img/seals/photo/components.webp', cta: SHOP,
    title: 'Ersatzteile und Sätze für Gleitringdichtungen', h1: 'Ersatzteile für Gleitringdichtungen',
    description: 'Gleitringe, Gegenringe, Federn, O-Ringe und komplette Dichtungssätze für Pumpen. Welche Teile Sie tauschen sollten und welche Angaben nötig sind.',
    lead: 'Einzelteile und komplette Sätze, viele davon sind über die Teilenummer des Pumpenherstellers zu finden.',
    blocks: [
      { h: 'Einzelteil oder Satz?', table: [['Situation', 'Empfehlung'], ['Dichtung ist undicht, Alter unbekannt', 'Kompletter Satz'], ['Nur O-Ring gequollen', 'Ursache klären, dann Elastomer wechseln'], ['Gleitfläche beschädigt', 'Beide Gleitringe und Nebendichtungen'], ['Cartridge-Dichtung verschlissen', 'Reparatursatz oder neue Einheit, je nach Zustand']] },
      { h: 'Teilenummer finden', p: ['Die Nummer steht oft auf der Verpackung, in der Ersatzteilliste der Pumpe oder auf dem Metallteil der Dichtung. Pumpentyp und Baujahr vom Typenschild helfen, wenn die Nummer fehlt.'] },
    ],
  },
  {
    url: '/de/ersatz-finden/', en: 'P040', nav: 'Ersatz finden', photo: '/img/seals/photo/kit.webp', cta: SHOP,
    title: 'Gleitringdichtung bestimmen und Ersatz finden', h1: 'Ersatz für Ihre Gleitringdichtung finden',
    description: 'Gleitringdichtung ohne Nummer? So bestimmen Sie Typ, Maße und Werkstoff und finden den passenden Ersatz nach OEM-Nummer, Pumpe oder Wellendurchmesser.',
    lead: 'Vier Wege führen zum Ersatz: Teilenummer, Pumpentyp, Baureihe oder Maße. Je mehr davon bekannt ist, desto sicherer das Ergebnis.',
    blocks: [
      { h: 'Vier Wege zum Ersatz', table: [['Sie haben', 'So gehen Sie vor'], ['OEM-Nummer', 'Nummer vollständig eingeben, auch Buchstaben und Endungen'], ['Pumpentyp', 'Hersteller, Modell und Baujahr vom Typenschild ablesen'], ['Baureihe der Dichtung', 'Zum Beispiel Typ 13, dazu der Wellendurchmesser'], ['Nur die alte Dichtung', 'Maße nehmen, Fotos von allen Seiten machen']] },
      { h: 'Diese Maße sind wichtig', ul: ['Wellendurchmesser', 'Außendurchmesser der rotierenden Einheit', 'Einbaulänge im zusammengebauten Zustand, nicht die entspannte Länge', 'Außendurchmesser und Höhe des Gegenrings'] },
      { h: 'Werkstoffcode lesen', p: ['Viele Dichtungen tragen einen Code nach EN 12756. Die Reihenfolge ist: erster Gleitring, zweiter Gleitring, Nebendichtung, Feder, übrige Metallteile.'], table: [['Buchstabe', 'Gleitring', 'Nebendichtung'], ['B', 'Kohle, kunstharzimprägniert', '–'], ['Q', 'Siliziumkarbid', '–'], ['U', 'Wolframkarbid', '–'], ['V', 'Aluminiumoxid-Keramik', 'FKM'], ['P', '–', 'NBR'], ['E', '–', 'EPDM']] },
      { h: 'Hinweis zu Herstellernamen', p: ['Herstellernamen und OEM-Nummern dienen nur dem Vergleich und gehören ihren Inhabern. SAP Parts ist ein unabhängiger Anbieter. Bitte prüfen Sie Maße und Einsatzdaten vor der Bestellung.'] },
    ],
  },
  {
    url: '/de/wissen/funktion/', en: 'P146', nav: 'Wissen', photo: '/img/seals/photo/multi.webp',
    title: 'Was ist eine Gleitringdichtung? Aufbau und Funktion', h1: 'Was ist eine Gleitringdichtung?',
    description: 'Eine Gleitringdichtung dichtet rotierende Wellen ab, meist in Pumpen. Aufbau, Funktion des Schmierfilms, Bauarten und Bestellangaben einfach erklärt.',
    lead: 'Eine Gleitringdichtung schließt den Spalt zwischen einer drehenden Welle und dem Gehäuse. Zwei sehr ebene Ringe laufen aufeinander, eine Feder oder ein Balg drückt sie zusammen.',
    blocks: [
      { h: 'Aufbau', table: [['Teil', 'Aufgabe'], ['Gleitring', 'Dreht sich mit der Welle'], ['Gegenring', 'Sitzt fest im Gehäuse'], ['Feder oder Balg', 'Hält die Flächen geschlossen und folgt kleinen Bewegungen'], ['Nebendichtungen', 'O-Ringe oder Gummibalg, dichten die Ringe zu Welle und Gehäuse ab'], ['Mitnehmer', 'Gewindestifte oder Stellring übertragen die Drehung']] },
      { h: 'Warum die Ringe nicht sofort verschleißen', p: ['Zwischen den Gleitflächen steht ein sehr dünner Film aus dem gepumpten Medium. Er trägt einen Teil der Last und führt Wärme ab. Deshalb tritt auch bei einer gesunden Dichtung eine winzige Menge Flüssigkeit oder Dampf aus. Fehlt der Film, läuft die Dichtung trocken und überhitzt in kurzer Zeit.'] },
      { h: 'Gleitringdichtung oder Stopfbuchse?', p: ['Eine Stopfbuchspackung braucht dauernd etwas Leckage und muss nachgezogen werden. Sie reibt an Welle oder Hülse. Eine Gleitringdichtung ist aufwendiger im Einbau, kommt dafür mit sehr geringer Leckage und ohne Nachstellen aus.'] },
      { h: 'Weiterlesen', links: [['/de/wissen/werkstoffe/', 'Werkstoffe und Gleitpaarungen'], ['/de/wissen/schadensbilder/', 'Schadensbilder und Ursachen'], ['/de/gleitringdichtungen/', 'Bauarten im Vergleich']] },
    ],
  },
  {
    url: '/de/wissen/werkstoffe/', en: 'P148', photo: '/img/seals/photo/faces.webp',
    title: 'Werkstoffe für Gleitringdichtungen: Kohle, SiC, Keramik', h1: 'Werkstoffe für Gleitringdichtungen',
    description: 'Kohle, Siliziumkarbid, Wolframkarbid oder Keramik? Gleitwerkstoffe, übliche Paarungen und Elastomere (NBR, EPDM, FKM) im Vergleich mit Codes.',
    lead: 'Gleitflächen und Elastomer werden immer zusammen betrachtet. Oft entscheidet der Gummi, ob die Dichtung hält.',
    blocks: [
      { h: 'Gleitwerkstoffe', table: [['Werkstoff', 'Code', 'Stärke', 'Schwäche'], ['Kohlegrafit', 'A, B', 'Selbstschmierend, verzeiht kurze Trockenphasen', 'Abrasive Feststoffe, starke Oxidationsmittel'], ['Siliziumkarbid (SiC)', 'Q', 'Sehr hart, leitet Wärme gut', 'Stoßempfindlich, Trockenlauf gegen sich selbst'], ['Wolframkarbid', 'U', 'Hart und zäh', 'Bindemetall wird von Säuren angegriffen'], ['Aluminiumoxid-Keramik', 'V', 'Preiswert, chemisch beständig', 'Schnelle Temperaturwechsel']] },
      { h: 'Übliche Paarungen', table: [['Paarung', 'Einsatz'], ['Kohle / Keramik', 'Sauberes Wasser, leichter Betrieb'], ['Kohle / SiC', 'Saubere Medien, auch warmes Wasser'], ['SiC / SiC', 'Medien mit Feststoffen'], ['Wolframkarbid / Wolframkarbid', 'Abrasive Medien und Stöße']] },
      { h: 'Elastomere', table: [['Elastomer', 'Code', 'Meist geeignet', 'Meist ungeeignet'], ['NBR', 'P', 'Wasser, Mineralöl, Fett', 'Ozon, sehr heißes Wasser'], ['EPDM', 'E', 'Heißwasser, Dampf, Reinigungsmittel', 'Mineralöl und Fett'], ['FKM', 'V', 'Öle, Kraftstoffe, viele Chemikalien', 'Dampf, Ammoniak, Ketone']], p: ['Prüfen Sie immer die genaue Mischung mit Medium, Konzentration und Temperatur.'] },
    ],
  },
  {
    url: '/de/wissen/schadensbilder/', en: 'P154', photo: '/img/seals/photo/kit.webp',
    title: 'Gleitringdichtung undicht? Schadensbilder und Ursachen', h1: 'Gleitringdichtung undicht: Schadensbilder und Ursachen',
    description: 'Risse, Riefen, gequollene O-Ringe: Was das Schadensbild einer undichten Gleitringdichtung verrät und was Sie vor dem Einbau der neuen prüfen sollten.',
    lead: 'Die alte Dichtung zeigt meist, warum sie ausgefallen ist. Heben Sie alle Teile auf und machen Sie Fotos, bevor Sie sie reinigen.',
    blocks: [
      { h: 'Schadensbild lesen', table: [['Das sehen Sie', 'Wahrscheinliche Ursache', 'Prüfen'], ['Feine radiale Risse in der harten Fläche', 'Überhitzung, Trockenlauf', 'Entlüftung, Zulauf, Spülung'], ['Ausbrüche an der Außenkante', 'Flächen öffnen und schließen, Schwingungen', 'Kavitation, Lager'], ['Tiefe Riefen', 'Feststoffe zwischen den Flächen', 'Spülung, härtere Paarung'], ['Zu breite Laufspur', 'Welle läuft unrund', 'Ausrichtung, Lager, Welle'], ['O-Ring gequollen oder weich', 'Elastomer passt nicht zum Medium', 'Werkstoffwahl, Reinigungsmittel'], ['O-Ring hart und rissig', 'Zu hohe Temperatur', 'Temperatur an der Dichtung'], ['Feder verklebt', 'Kristalle oder Fasern', 'Spülung, geschützte Feder']] },
      { h: 'Wann tritt die Leckage auf?', table: [['Zeitpunkt', 'Zuerst prüfen'], ['Sofort nach dem Start', 'Gleitfläche beschädigt, O-Ring eingeklemmt, Einbaulänge falsch'], ['Nur im Stillstand', 'Ring oder Feder hängt auf der Welle'], ['Nur im Betrieb', 'Schwingungen, Ausrichtung, Verdampfen'], ['Nach Wochen', 'Feststoffe, falsches Elastomer, Trockenstarts'], ['Nach Jahren', 'Normaler Verschleiß']] },
      { h: 'Vor dem Einbau der neuen Dichtung', ul: ['Rundlauf und Axialspiel der Welle prüfen.', 'Grate und Ablagerungen entfernen.', 'Gleitflächen sauber und trocken halten, nicht berühren.', 'Kein Mineralfett auf EPDM.', 'Pumpe vor dem Start füllen und entlüften.'] },
    ],
  },
  {
    url: '/de/ueber-uns/', en: 'P172', nav: 'Über uns', photo: '/img/seals/photo/cartridge_pair.webp',
    title: 'SAP Parts: Dichtungstechnik aus Leverkusen seit 2009', h1: 'Dichtungstechnik aus Leverkusen',
    description: 'SAP Parts Europe GmbH in Leverkusen: Gleitringdichtungen, Ersatzteile, technische Beratung und Sonderlösungen für Pumpen und Anlagen seit 2009.',
    lead: 'SAP Parts arbeitet seit 2009 an Gleitringdichtungen, Ersatzteilen und kundenspezifischen Lösungen für Pumpen und Anlagen.',
    blocks: [
      { h: 'Woran wir arbeiten', ul: ['Ersatz für vorhandene Gleitringdichtungen nach Nummer, Muster oder Zeichnung', 'Auswahl von Gleitpaarung und Elastomer für das jeweilige Medium', 'Sonderausführungen für Druck, Temperatur und besondere Einbauräume'] },
      { h: 'So erreichen Sie uns', p: ['SAP Parts Europe GmbH, Benzstrasse 21, 51381 Leverkusen. Telefon +49 2171 3629923, E-Mail europe@sapparts.com.'], links: [['/de/kontakt/', 'Anfrage senden'], ['/legal-notice/', 'Impressum (englisch)']] },
    ],
  },
  {
    url: '/de/kontakt/', en: 'P202', nav: 'Kontakt', photo: '/img/seals/photo/kit.webp',
    title: 'Kontakt und Anfrage für Gleitringdichtungen', h1: 'Anfrage für Gleitringdichtungen',
    description: 'Gleitringdichtung anfragen: Senden Sie Foto, Teilenummer oder Maße an SAP Parts in Leverkusen. Telefon, E-Mail und Checkliste für ein schnelles Angebot.',
    lead: 'Schreiben Sie uns oder rufen Sie an. Ein Foto der alten Dichtung und der Wellendurchmesser reichen für den Anfang.',
    blocks: [
      { h: 'Direkt erreichen', links: [['tel:+4921713629923', '+49 2171 3629923'], ['mailto:europe@sapparts.com?subject=Anfrage%20Gleitringdichtung', 'europe@sapparts.com']] },
      { h: 'Das hilft uns bei der Anfrage', ul: ['Nummer auf der Dichtung oder OEM-Nummer', 'Hersteller und Typ der Pumpe', 'Wellendurchmesser und Einbaulänge', 'Medium, Temperatur, Druck und Drehzahl', 'Fotos der alten Dichtung, gern mit sichtbarem Schaden', 'Benötigte Stückzahl'] },
    ],
  },
]
