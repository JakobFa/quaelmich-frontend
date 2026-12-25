/**
 * Neuigkeiten für die Nutzer, neueste zuerst. Jede neue Version bekommt hier einen Eintrag.
 * Änderungen, die man in der App merkt, werden aus Nutzersicht beschrieben.
 * Rein technische Änderungen nicht im Detail erklären, nur kurz erwähnen, damit klar ist,
 * warum die Version gestiegen ist, z. B.:
 *   { kind: 'Besser', title: 'Technische Verbesserungen', text: 'Kleinere technische Verbesserungen im Hintergrund.' }
 */
export type ChangeKind = 'Neu' | 'Besser'

export type Change = { kind: ChangeKind; title: string; text: string }

export type Release = {
  /** ISO-Datum des Tages */
  date: string
  /** nur wenn die Version bekannt ist */
  version?: string
  changes: Change[]
}

export const changelog: Release[] = [
  {
    date: '2026-12-25',
    version: '0.9.94',
    changes: [
      {
        kind: 'Besser',
        title: 'Festive 500 bei Strava ganz vorn',
        text: 'Schreibt quaelmich dein Training zu Strava, heißt deine Fahrt vom 24. bis 31. Dezember nach der Festive 500, z. B. „Festive 500: 187 von 500 km“, auch wenn du länger oder kürzer fährst als geplant. In der Beschreibung steht der Stand jetzt ganz oben. Titel, die du selbst vergeben hast, bleiben.',
      },
    ],
  },
  {
    date: '2026-12-22',
    version: '0.9.93',
    changes: [
      {
        kind: 'Neu',
        title: 'Dein Stand bei der Festive 500',
        text: 'Vom 24. bis 31. Dezember siehst du oben im Plan, wie viele der 500 Kilometer du schon hast. Es zählen alle Radfahrten, draußen und auf der Rolle. Schreibt quaelmich dein Training in die Strava-Beschreibung, steht der Stand auch dort. Auf dem Story-Overlay für Instagram ist er in diesen Tagen ebenfalls dabei.',
      },
      {
        kind: 'Besser',
        title: 'Story-Overlay zeigt die Strecke auch bei Zusatzfahrten',
        text: 'Bisher war die gefahrene Strecke nur bei geplanten Einheiten auf dem Overlay. Jetzt ist sie auch bei Fahrten ohne geplantes Training dabei, wenn sie mit GPS aufgezeichnet wurden.',
      },
    ],
  },
  {
    date: '2026-12-13',
    version: '0.9.92',
    changes: [
      {
        kind: 'Besser',
        title: 'Story-Overlay zeigt, dass du gefahren bist',
        text: 'Das Story-Overlay für Instagram trägt jetzt ein Abzeichen „Gefahren“. Darunter stehen klein deine gemessenen Werte aus Strava oder intervals.icu: Durchschnittspuls, verbrauchte Kalorien und Durchschnittsleistung oder Maximalpuls. Fehlt ein Wert, bleibt er einfach weg.',
      },
    ],
  },
  {
    date: '2026-12-12',
    version: '0.9.91',
    changes: [
      {
        kind: 'Besser',
        title: 'Technische Verbesserungen',
        text: 'Kleinere technische Verbesserungen im Hintergrund.',
      },
    ],
  },
  {
    date: '2026-12-11',
    version: '0.9.90',
    changes: [
      {
        kind: 'Neu',
        title: 'Runden für draußen',
        text: 'Bei jedem geplanten Training siehst du jetzt, wie viele Kilometer du draußen fahren kannst, getrennt für Straße und Gravel. In der Tagesliste steht es kurz dabei. Dazu gibt es einen Rat für die Höhenmeter und bei Intervallen einen passenden Anstieg. quaelmich zeigt dir außerdem bis zu drei deiner Strava-Routen, die zur Einheit passen. Eigene Runden, etwa aus Komoot, kannst du als GPX-Datei hinzufügen. Dabei speichert quaelmich nur Name, Länge, Höhenmeter und Untergrund. Neue Runden planst du mit einem Tipp in Komoot, Strava oder RideWithGPS.',
      },
    ],
  },
  {
    date: '2026-12-08',
    version: '0.9.89',
    changes: [
      {
        kind: 'Besser',
        title: 'Deine Woche auf einen Blick',
        text: 'Direkt unter dem heutigen Training siehst du jetzt deine ganze Woche als kleine Balken: je höher, desto anstrengender der Tag. Erledigtes hat einen Haken. Tipp auf einen Tag, dann springst du zu ihm im Plan. Die Planseite ist außerdem kompakter, auf dem Handy und am Computer, damit du weniger scrollen musst. „Zeit ändern“, „Plan pausieren“ und „Krank melden“ findest du jetzt unter der Tagesliste.',
      },
    ],
  },
  {
    date: '2026-12-07',
    version: '0.9.87',
    changes: [
      {
        kind: 'Neu',
        title: 'Neues Logo, neue Planseite',
        text: 'quaelmich sieht jetzt aus wie ein altes Tour-Plakat. Ganz oben steht groß, was heute dran ist, mit runden Formen passend zum Training: eine ruhige Scheibe für Grundlage, Ringe für harte Intervalle, eine untergehende Sonne am Ruhetag. Darunter stehen in einer Zeile deine Werte. Tipp darauf, dann siehst du Verlauf und Vergleich. Deine Saison ist ein Steigungsprofil bis zum Ziel: Harte Wochen sind Anstiege, Erholungswochen Abfahrten, und der Punkt zeigt, wo du gerade bist. Tipp auf eine Woche, um sie zu öffnen.',
      },
      {
        kind: 'Besser',
        title: 'Aufgeräumter und eigener',
        text: 'Startseite, Workouts, Profil und Einstellungen sehen jetzt auch aus wie ein Plakat. Die Trainingszonen haben jetzt überall unsere Farben: Violett und Flieder für lockeres Fahren bis Tempo, Orange ab der Schwelle, Weiß für Sprints. Dazu weniger Kästen und besser lesbare Schrift. Knöpfe und Hinweise wie „erledigt“, „Beta“ oder „KI“ sind jetzt halbrund statt eckig. Dazu kleine Details von der Straße: Heute erkennst du an den zwei schrägen Balken aus dem Logo und am Ruhetag ist die Schranke unten.',
      },
      {
        kind: 'Besser',
        title: 'Knöpfe geben Rückmeldung',
        text: 'Knöpfe reagieren jetzt sichtbar, sobald du sie drückst, und aufklappende Bereiche erscheinen mit einem kurzen Übergang. Bedienst du quaelmich mit der Tastatur, siehst du immer, wo du gerade bist. Hast du am Gerät „Bewegung reduzieren“ an, wird nur sanft eingeblendet.',
      },
      {
        kind: 'Neu',
        title: 'Hinweis, wenn Schlafdaten fehlen',
        text: 'Kommen seit zwei Tagen oder länger keine neuen Schlafdaten an, sagt dir quaelmich das jetzt auf der Planseite und in den Einstellungen – und ob du deine Uhr- oder Sync-App öffnen solltest oder ob intervals.icu gerade nicht erreichbar ist.',
      },
      {
        kind: 'Besser',
        title: 'Startseite sitzt fest',
        text: 'Auf dem Handy lässt sich die Startseite nicht mehr versehentlich zur Seite schieben.',
      },
      {
        kind: 'Besser',
        title: 'Klarer Hinweis beim Strava-Limit',
        text: 'Strava lässt nur eine begrenzte Zahl von Personen zu. Sind alle Plätze belegt, steht das jetzt direkt in den Einstellungen, bevor du dich verbindest. Wer schon verbunden ist, bleibt es.',
      },
    ],
  },
  {
    date: '2026-12-06',
    version: '0.9.75',
    changes: [
      {
        kind: 'Besser',
        title: 'Form zählt jetzt deine Vorgeschichte',
        text: 'Fitness und Ermüdung fangen nicht mehr beim Planstart bei null an. quaelmich holt einmal rund vier Monate deiner Fahrten aus intervals.icu bzw. Strava nach und rechnet von dort weiter. Wer vor dem Plan schon viel gefahren ist, sieht dadurch nicht mehr wochenlang „sehr müde“ aus. Auch ältere Fahrten zählen weiter zur Fitness, nachdem quaelmich ihre Strava-Daten löschen muss.',
      },
      {
        kind: 'Besser',
        title: '„Zu viel“ nur, wenn du über den Plan hinaus fährst',
        text: 'Fährst du ungefähr so viel wie geplant (bis 15 % mehr), zeigt „Letzte 7 Tage“ kein „Zu viel“ mehr. Diesen Sprung hat dein Plan so vorgesehen. Krankheits-, Verletzungs- und Pausentage drücken den Schnitt, mit dem verglichen wird, nicht mehr nach unten.',
      },
    ],
  },
  {
    date: '2026-12-04',
    version: '0.9.74',
    changes: [
      {
        kind: 'Besser',
        title: 'Story-Overlay mit deiner Leistung',
        text: 'Ist eine gefahrene Einheit ausgewertet, zeigt das Story-Overlay gleich deine gefahrene Kurve über den Zielbereichen, dazu deine Durchschnittsleistung (ohne Wattmesser den Schnittpuls). Das reine Trainingsprofil gibt es weiter unter „Nur Plan“.',
      },
      {
        kind: 'Neu',
        title: 'Deine Route im Story-Overlay',
        text: 'Bist du die Einheit draußen gefahren, zeichnet das Story-Overlay deine Route neben die Zahlen: nur die Form der Strecke, ohne Karte. Auf der Rolle bleibt der Platz frei.',
      },
    ],
  },
  {
    date: '2026-11-28',
    version: '0.9.72',
    changes: [
      {
        kind: 'Besser',
        title: 'Klare Ampel in der Statuskarte',
        text: 'Grün heißt gut, Gelb heißt aufpassen, Rot heißt zu viel oder zu wenig – Rot ist jetzt ein echtes Rot und nicht mehr mit dem Orange der Hervorhebungen zu verwechseln. Auch das Logo trägt jetzt das neue Orchideen-Pink.',
      },
      {
        kind: 'Besser',
        title: 'Neue Farben: Orchidee, Violett und Orange',
        text: 'quaelmich hat drei Farben, die alle mitspielen: Orchideen-Pink für Text und Linien, tiefes Violett für Flächen und Signal-Orange für alles, was heraussticht – Zahlen, Überschriften, der aktive Menüpunkt, der heutige Tag und der wichtigste Knopf.',
      },
    ],
  },
  {
    date: '2026-11-27',
    version: '0.9.69',
    changes: [
      {
        kind: 'Besser',
        title: 'Schlaf & Erholung: Verlauf bis 12 Monate zurück',
        text: 'quaelmich holt deine Werte aus intervals.icu jetzt bis zu einem Jahr zurück, nicht nur die letzten vier Wochen. Hast du die Übernahme schon an, tippe in den Einstellungen einmal auf „Jetzt abrufen“.',
      },
      {
        kind: 'Neu',
        title: 'Deine KI setzt die Wochenart',
        text: 'Im KI-Modus kann deine KI jetzt auch die Art einer Woche festlegen – Grundlage, Aufbau, Spitze, Tapering oder Erholung. Plant sie eine Woche ruhiger, steht im Zeitstrahl oben im Plan dann auch „Erholung“.',
      },
      {
        kind: 'Besser',
        title: 'Verlauf in der Statuskarte',
        text: 'Form, Schlaf und Erholung zeigen jetzt einen kleinen Verlauf der letzten 14 Tage. Das grüne Band ist dein eigener Normalbereich, der Punkt der heutige Wert – so siehst du auf einen Blick, ob du gerade drüber oder drunter liegst. Bei der Form zeigt die gestrichelte Linie die Null: darüber frisch, darunter müde.',
      },
      {
        kind: 'Besser',
        title: 'Aufgeräumte Einstellungen',
        text: 'Die Einstellungen sind jetzt kompakt: Jeder Bereich zeigt zugeklappt nur seinen Namen und eine Zeile, worum es geht. Antippen klappt ihn auf. Im Plan steht im KI-Modus statt des Hinweistexts nur noch ein kleines ✦ KI-Modus an – antippen erklärt, was das heißt.',
      },
      {
        kind: 'Neu',
        title: 'Statuskarte im Plan',
        text: 'Oben im Plan siehst du jetzt auf einen Blick, wie es dir geht: Form (frisch, ausgeglichen, im Training, müde), deine FTP mit Watt pro Kilo, Schlaf der letzten Nacht und Erholung (Ruhepuls, HRV) im Vergleich zu deinem Schnitt, die Belastung der letzten 7 Tage und deine Serie. Alles rechnet quaelmich selbst, Schlaf und Erholung kommen aus intervals.icu, wenn du sie eingeschaltet hast. Im KI-Modus steht darunter ein kurzer Satz deiner KI zu deiner Form.',
      },
      {
        kind: 'Neu',
        title: 'Schlaf & Erholung für deine KI',
        text: 'Im KI-Modus kann deine KI jetzt auch Schlaf, Ruhepuls, HRV und Schritte aus intervals.icu lesen und in ihre Einschätzung und Planung einbeziehen – nur wenn du es in den Einstellungen unter „Schlaf & Erholung“ extra freigibst. Die Freigabe nimmst du dort jederzeit zurück.',
      },
      {
        kind: 'Neu',
        title: 'KI-Zeichen im Plan',
        text: 'Einheiten, die deine KI im KI-Modus geplant oder geändert hat, tragen jetzt ein kleines ✦ KI – statt überall „angepasst“. Änderst du eine Einheit selbst in der App, ist sie wieder deine Entscheidung und das Zeichen verschwindet.',
      },
      {
        kind: 'Neu',
        title: 'Einschätzung von deiner KI',
        text: 'Im KI-Modus setzt jetzt deine KI die Einschätzung oben auf der Planseite – nach jedem Abgleich mit deinen Fahrten, mit ein, zwei Sätzen, worauf es gerade ankommt. Hat sie sich länger als anderthalb Tage nicht gemeldet, siehst du wieder die Rechnung von quaelmich und einen Hinweis dazu. Den neuen Start-Auftrag findest du in den Einstellungen unter KI-Modus.',
      },
      {
        kind: 'Besser',
        title: 'Profil und Einstellungen getrennt',
        text: 'Unter „Profil“ steht jetzt nur noch dein sportliches Profil: Werte, Zonen, Ziel, Events und Verfügbarkeit. Strava, intervals.icu, Schlaf & Erholung, Kalender, KI-Modus, die App fürs Handy und dein Konto findest du im neuen Reiter „Einstellungen“.',
      },
      {
        kind: 'Neu',
        title: 'Schlaf & Erholung von intervals.icu',
        text: 'Schlaf und Erholung kommen jetzt von intervals.icu – egal, woher sie dort stammen: Garmin, Oura, Whoop oder Apple Health über eine Zusatz-App. Schalte es in den Einstellungen unter „Schlaf & Erholung“ ein; quaelmich zeigt dir dann Schlafdauer, Schlafbewertung, Ruhepuls, HRV und Schritte der letzten Tage. Nur mit deiner Einwilligung und jederzeit wieder weg, samt allen Daten.',
      },
    ],
  },
  {
    date: '2026-11-24',
    version: '0.9.59',
    changes: [
      {
        kind: 'Neu',
        title: 'Trainingstagebuch im Kalender',
        text: 'In deinem abonnierten Kalender steht jetzt auch, warum eine Einheit ausgefallen ist: "Krank", "Verletzt", "Pause" oder "Nicht gemacht" mit dem Grund, mit der geplanten Einheit in der Beschreibung. Der Kalender zeigt das letzte Jahr. Kommende Tage zeigen weiter nur, was ansteht.',
      },
      {
        kind: 'Besser',
        title: 'Längere eigene Workouts und weniger Sperren für deine KI',
        text: 'Eigene Workouts dürfen jetzt bis zu 12 Stunden lang sein, zum Beispiel für einen 300-km-Tag. Deine KI kann außerdem einzelne Tage fest freihalten, Grundlage ab 30 Minuten wählen und einen von dir gewählten Tag ersetzen, wenn sie es so plant.',
      },
      {
        kind: 'Neu',
        title: 'Deine KI als Trainer',
        text: 'Im KI-Modus darf deine KI jetzt alles am Plan ändern: Einheiten an jedem Tag setzen, verschieben, entfernen und tauschen, eigene Workouts bauen und ändern und weitere Events verwalten. Der Start-Auftrag im Profil (und der neue Auftrag "Plan erstellen und täglich prüfen" in deiner KI-App) lässt sie aus deiner eingetragenen Zeit den passenden Plan für dein Ziel bauen und, wenn deine KI-App das kann, täglich mit deinen Fahrten abgleichen.',
      },
      {
        kind: 'Neu',
        title: 'KI-Modus im Plan sichtbar',
        text: 'Ist der KI-Modus an, siehst du es jetzt oben in deinem Plan, mit Link zum Profil zum Ausschalten. Dein Plan passt sich dann nicht mehr von selbst an. Außerdem bietet quaelmich deiner KI jetzt fertige Aufträge an, zum Beispiel Plan prüfen, Woche umplanen oder eigenes Workout bauen, und im Profil gibt es einen Start-Auftrag zum Kopieren, der deiner KI erklärt, wie sie mit quaelmich arbeitet.',
      },
      {
        kind: 'Neu',
        title: 'KI-Modus: dein Plan bleibt, wie er ist',
        text: 'Solange der KI-Modus an ist, ändert quaelmich deinen Plan nicht mehr von selbst: keine automatische Anpassung an deine Fahrten, keine Neuberechnung pro Woche, keine automatische Verlängerung bei einem Ziel ohne Event. Deine eigenen Änderungen in der App und die deiner KI gelten weiter. Schaltest du den KI-Modus aus, läuft die Automatik wieder.',
      },
      {
        kind: 'Besser',
        title: 'KI-Modus: Hinweis zu deinen Fahrten',
        text: 'Im Profil und beim Verbinden steht jetzt, dass deine KI deine gefahrenen Fahrten nicht von quaelmich bekommt. Wenn sie diese braucht, gibst du sie ihr selbst, zum Beispiel über den Strava-Konnektor in Claude. Auch die Anleitung für die KI sagt das jetzt, damit sie nichts erfindet.',
      },
      {
        kind: 'Neu',
        title: 'Deine KI kann deinen Plan ändern',
        text: 'Mit eingeschaltetem KI-Modus kann deine eigene KI, zum Beispiel Claude, jetzt auch etwas ändern: Einheiten überspringen, tauschen oder anpassen, dich krank oder gesund melden, den Urlaub eintragen, dein sportliches Ziel und das Event ändern und den ganzen Plan neu erstellen. Jede Änderung bestätigst du in deiner KI-App, bevor sie gemacht wird. Beim Verbinden siehst du, was die KI darf.',
      },
      {
        kind: 'Neu',
        title: 'KI-Modus',
        text: 'Im Profil kannst du jetzt den KI-Modus einschalten und deine eigene KI, zum Beispiel Claude, mit quaelmich verbinden. Sie liest deinen Plan, dein Profil und die Workout-Bibliothek und erklärt dir, warum dein Training so aussieht. Keine gefahrenen Fahrten, keine Strava-Daten, keine Freitexte. Der KI-Modus ist standardmäßig aus, und wenn du ihn ausschaltest, enden alle Verbindungen sofort.',
      },
      {
        kind: 'Neu',
        title: 'Krankheit rückwirkend beenden',
        text: 'Du warst schon früher wieder gesund, als du es gemeldet hast? Öffne im Kalender einen vergangenen Krankheitstag und tippe auf "Ab diesem Tag war ich wieder gesund". Ab dort gilt dein Plan wieder, die Tage davor bleiben als krank markiert.',
      },
    ],
  },
  {
    date: '2026-11-09',
    version: '0.9.50',
    changes: [
      {
        kind: 'Neu',
        title: 'Neues App-Icon',
        text: 'Das Icon zeigt jetzt das Q aus unserem Schriftzug, damit es sich klar von anderen Rad-Apps unterscheidet. Du siehst es im Browser-Tab und auf dem Startbildschirm. Falls noch das alte Icon angezeigt wird, hilft ein Neuladen oder erneutes Hinzufügen zum Startbildschirm.',
      },
    ],
  },
  {
    date: '2026-11-07',
    version: '0.9.49',
    changes: [
      {
        kind: 'Besser',
        title: 'Erholungswoche wirklich leichter',
        text: 'Bei wenig Zeit pro Woche war die Erholungswoche manchmal so anstrengend wie die Wochen davor. Jetzt ist sie immer leichter: kürzere, lockerere Fahrten und, wenn nötig, ohne die kurze Qualitätseinheit.',
      },
      {
        kind: 'Besser',
        title: 'Soll gegen Ist über die ganze Einheit',
        text: 'Bei Intervall-Einheiten zeigt der Graph jetzt die ganze Fahrt mit den Zielbereichen für Einrollen, Pausen und Ausrollen. Dazu steht, wie viel der Zeit du insgesamt im Zielbereich warst.',
      },
      {
        kind: 'Neu',
        title: 'Story-Overlay mit deiner Wattkurve',
        text: 'Beim Story-Overlay kannst du jetzt wählen: wie bisher mit dem Profil des Trainings oder als „Soll & Ist“ mit deiner gefahrenen Kurve über den Zielbereichen.',
      },
    ],
  },
  {
    date: '2026-11-06',
    version: '0.9.47',
    changes: [
      {
        kind: 'Besser',
        title: 'Kurze Fahrt kostet keinen Trainingstag',
        text: 'Eine kurze Fahrt an deinem Ruhetag, zum Beispiel zur Arbeit, zählt nicht mehr als Trainingstag. Der Plan streicht deshalb keinen anderen Tag dieser Woche.',
      },
    ],
  },
  {
    date: '2026-11-05',
    version: '0.9.46',
    changes: [
      {
        kind: 'Besser',
        title: 'Im Player gefahren = erledigt',
        text: 'Fährst du ein Workout aus deinem Plan im Player, ist es danach automatisch abgehakt. Die Fahrt bei Strava oder intervals.icu wird über die Startzeit zugeordnet, ohne dass du noch bestätigen musst – und wenn du es eingeschaltet hast, steht das Training gleich in der Strava-Beschreibung.',
      },
      {
        kind: 'Besser',
        title: 'Neue FTP direkt bei Strava',
        text: 'Hast du die Strava-Beschreibung eingeschaltet, steht nach einem Rampentest deine neue FTP ganz oben in der Beschreibung und im Titel der Fahrt, z. B. „Rampentest · FTP 305 W“.',
      },
      {
        kind: 'Besser',
        title: 'Pendeln nimmt dir keine Einheiten mehr weg',
        text: 'Für Pendelfahrten wird im Plan nichts mehr im Voraus freigehalten. Sie zählen, sobald sie gefahren und eingetragen sind – dann richtet sich der Plan der nächsten Tage danach.',
      },
      {
        kind: 'Besser',
        title: 'Plan rechnet mit deiner Belastung, nicht nur mit Minuten',
        text: 'Dein Wochenumfang richtet sich jetzt auch nach der Belastung (TSS) deiner letzten Wochen – eine Stunde Schwelle zählt mehr als eine Stunde locker rollen. Fährst du regelmäßig zusätzlich, etwa zur Arbeit, plant quaelmich dafür Platz ein: Eine kurze lockere Einheit an so einem Tag entfällt, statt dich zusätzlich zu ermüden. Und in einer Woche werden höchstens zwei lockere Fahrten auf das Minimum gekürzt – die übrigen Minuten kommen auf deine anderen Tage.',
      },
      {
        kind: 'Neu',
        title: 'Rampentest erkennt, wenn nichts mehr geht',
        text: 'Fährst du den Rampentest im Player mit Watt vom Trainer, merkt quaelmich, wenn du eine Stufe nicht mehr schaffst – die Leistung bleibt deutlich unter dem Ziel oder die Trittfrequenz bricht ein. Dann fragt der Player, ob der Test endet. Trittst du wieder an, läuft er weiter; sonst endet er nach ein paar Sekunden von selbst und zeigt dir deine neue FTP.',
      },
    ],
  },
  {
    date: '2026-11-04',
    version: '0.9.43',
    changes: [
      {
        kind: 'Besser',
        title: 'Erholung auch kurz vor dem Event',
        text: 'Liegt dein Event nur noch wenige Wochen entfernt, fällt die letzte Erholungswoche davor nicht mehr weg – sonst kämen zu viele Belastungswochen am Stück bis zum Tapering. Und es gibt nie mehr als zwei Erholungswochen hintereinander.',
      },
      {
        kind: 'Besser',
        title: 'Erholungswochen kommen zuverlässiger',
        text: 'Wer unter der Woche oft nicht zum Fahren kommt, bekommt trotzdem regelmäßig eine Erholungswoche – sie wird höchstens einmal verschoben. Und fällt eine Erholungswoche in einen Urlaub, in dem du viel fährst, zählt sie nicht als erledigt: Danach wird es wieder ruhiger.',
      },
      {
        kind: 'Besser',
        title: 'Nach einer ausgefallenen Erholungswoche passt der Rhythmus wieder',
        text: 'Entfällt eine Erholungswoche, weil du ohnehin ruhiger gefahren bist, zählt dein Plan ab der letzten Woche, die so ruhig war wie eine Erholungswoche – die nächste kommt dann nach einem normalen Block statt erst Wochen später. Warst du nur etwas weniger unterwegs, rückt sie einfach eine Woche nach hinten. Die Phasen bis zu deinem Event bleiben dabei, wo sie sind.',
      },
      {
        kind: 'Besser',
        title: 'Erholungswochen richten sich nach dem, was du gefahren bist',
        text: 'Waren die letzten Wochen ohnehin ruhiger als davor – etwa nach einem Rennen oder Urlaub –, entfällt die nächste Erholungswoche und du trainierst normal weiter. Bist du in den letzten zwei Wochen deutlich mehr gefahren als sonst, kommt sie dafür eine Woche früher. Und in Erholungswochen mit vielen Trainingstagen bleibt der Tag nach dem Wochenende frei, ein lockerer Tag bekommt ein paar kurze Antritte – statt jeden Tag dieselbe kurze Grundlage.',
      },
      {
        kind: 'Besser',
        title: 'KI-Zugang vorerst abgeschaltet',
        text: 'Die Verbindung zu KI-Apps wie Claude ist bis auf Weiteres abgeschaltet. Dein Plan richtet sich nach deinen gefahrenen Fahrten, auch denen aus Strava – und Strava erlaubt nicht, dass daraus Abgeleitetes an eine KI geht. Bestehende Verbindungen funktionieren nicht mehr.',
      },
      {
        kind: 'Besser',
        title: 'Dein Plan merkt sich, was du schon konntest',
        text: 'Nach einer Pause startet der Plan nicht mehr bei null, sondern berücksichtigt deine besten vier Wochen der letzten zwei Monate – nach Krankheit oder Verletzung gilt das nicht. Harte Einheiten liegen nicht mehr am Tag nach einer langen Ausfahrt, und Tempo, Sweet Spot und Schwelle steigern sich länger, mit längeren Blöcken. Trainierst du auf eine gute Zeit in einem Ultra, bekommt jede zweite lange Ausfahrt Tempo-Blöcke.',
      },
      {
        kind: 'Besser',
        title: 'Ruhetage bleiben Ruhetage',
        text: 'Ein Tag ohne geplantes Training ist jetzt immer als Ruhetag markiert – auch wenn du an dem Tag frei gefahren bist.',
      },
      {
        kind: 'Besser',
        title: 'Strava: klarere Regeln für deine Daten',
        text: 'Von Strava übernommene Fahrten bleiben höchstens 6 Tage gespeichert und werden dann neu geholt. Wenn du Strava trennst oder dein Konto löschst, bekommst du eine Bestätigung per E-Mail. Neu sind die Nutzungsbedingungen, die Datenschutzerklärung ist ausführlicher.',
      },
      {
        kind: 'Neu',
        title: 'Claude kann deinen Plan lesen',
        text: 'Im Profil unter "KI-Zugang" findest du die Adresse, mit der du Claude als Konnektor mit quaelmich verbindest. Danach kann Claude deinen Trainingsplan, dein Profil und die Workout-Bibliothek lesen und dir erklären, warum dein Plan so aussieht. Gefahrene Fahrten und Strava-Daten bekommt Claude nicht. Das läuft über dein eigenes Claude-Konto, du erlaubst jede Verbindung selbst und kannst sie jederzeit beenden. Änderungen am Plan kommen später.',
      },
      {
        kind: 'Neu',
        title: 'Krank melden – in beide Richtungen',
        text: 'Mit "Krank melden" hältst du deinen Plan an, bis du "Wieder gesund" sagst – er steht dann komplett still, auch für die kommenden Wochen. Hast du die App erst nach Krankheitsbeginn geöffnet, trägst du den Beginn einfach rückwirkend ein. Eine schon vorbeigegangene Krankheit kannst du ebenfalls nachtragen. Nach über einer Woche Krankheit startet eine lockere Einstiegswoche ohne harte Einheiten.',
      },
      {
        kind: 'Besser',
        title: 'Der Plan richtet sich nach dem, was du wirklich gefahren bist',
        text: 'Der Umfang der nächsten Wochen baut auf deinen gefahrenen Minuten auf, nicht nur auf dem Plan. Hast du eine Belastungswoche zu weniger als 70 % geschafft, entfällt die Erholungswoche danach – du hast dich ja nicht überlastet. Erholungswochen sind außerdem nicht mehr so leer: bei wenig Zeit mit etwas Grundlage und einer kurzen, leichten Einheit.',
      },
      {
        kind: 'Neu',
        title: 'Dein Plan als Kalender-Abo',
        text: 'Im Profil unter "Kalender" bekommst du einen geheimen Link, den du in Apple Kalender, Google Kalender oder Outlook abonnierst. Deine Einheiten stehen dann als ganztägige Einträge im Kalender und aktualisieren sich von selbst, wenn sich dein Plan ändert (je nach App nach einigen Minuten bis einem Tag).',
      },
    ],
  },
  {
    date: '2026-11-03',
    version: '0.9.33',
    changes: [
      {
        kind: 'Neu',
        title: 'Der Rampentest feuert dich an',
        text: 'Im Player siehst du beim FTP-Test in jeder Minute einen Spruch: erst zum Einrollen, dann härter, kurz vor dem Ende jeder Stufe und wenn du pausierst.',
      },
      {
        kind: 'Besser',
        title: 'Strava-Titel mit dem Namen des Trainings',
        text: 'Bestätigst du ein Training, setzt quaelmich den Titel der Strava-Fahrt auf den Namen des Trainings – aber nur, wenn die Fahrt noch den Standardtitel von Strava hat ("Radfahrt am Abend"). Eigene Titel bleiben immer stehen.',
      },
      {
        kind: 'Besser',
        title: 'Story-Overlay mit Intervallblöcken',
        text: 'Über den Zahlen zeigt das Overlay jetzt das Profil des Trainings, mit den Blöcken in den Farben der Zonen.',
      },
      {
        kind: 'Neu',
        title: 'Neuigkeiten-Seite',
        text: 'Tipp auf den Beta-Stempel: Hier steht, was sich in quaelmich geändert hat.',
      },
      {
        kind: 'Neu',
        title: 'Story-Overlay für Instagram',
        text: 'Bei jeder gefahrenen Einheit und Zusatzfahrt gibt es ein durchsichtiges Bild mit Dauer, Distanz und TSS. Teilen oder speichern und in der Story über dein Foto legen.',
      },
      {
        kind: 'Besser',
        title: 'Der Plan startet passend zu deinem Level',
        text: 'Wer als Leistungsfahrer startet, bekommt gleich mehr Umfang, Einsteiger beginnen sanfter. Wer wenig Zeit hat, nutzt sie von Anfang an besser aus.',
      },
      {
        kind: 'Besser',
        title: 'Lange Wochenenden mit Plan',
        text: 'Höchstens zwei lange Tage pro Woche. Für lange Events (Ultra, Bikepacking) gibt es ab "Ambitioniert" abwechselnd zwei lange Tage hintereinander – als Vorbereitung auf mehrere Tage im Sattel.',
      },
      {
        kind: 'Besser',
        title: 'Leichtere Ersatz-Einheit passt immer in deine Zeit',
        text: 'Nach einer sehr harten Fahrt ersetzt quaelmich die nächste harte Einheit durch eine leichtere. Die ist jetzt nie länger als der Tag Zeit hat.',
      },
      {
        kind: 'Besser',
        title: 'Aufwärmen als Stufen auf dem Wahoo',
        text: 'Rampen kommen als feste Stufen auf deinen ELEMNT, weil er bei einem Bereich nur die Mitte fährt.',
      },
    ],
  },
  {
    date: '2026-11-02',
    version: '0.9.29',
    changes: [
      {
        kind: 'Neu',
        title: 'Zeit pro Tag zum Auswählen',
        text: 'Im Profil wählst du die Stunden pro Tag in halben Stunden aus, statt sie einzutippen.',
      },
      {
        kind: 'Besser',
        title: 'Strava hat Vorrang',
        text: 'Kommt eine Fahrt aus beiden Quellen, zählt die Strava-Version – auch wenn sie später ankommt. Zusatzfahrten zeigen, woher sie stammen.',
      },
      {
        kind: 'Besser',
        title: 'Pulsziele für lange lockere Fahrten',
        text: 'Bei Fahrten ab 1,5 Stunden liegt die Obergrenze bei 75 % deines Maximalpulses. Die Belastung (TSS) aus dem Puls ist bei Stop-and-go genauer.',
      },
      {
        kind: 'Besser',
        title: 'Erholungswoche nach spätestens drei harten Wochen',
        text: 'Auch in der Spitzenphase. Die Woche danach startet frisch.',
      },
    ],
  },
  {
    date: '2026-11-01',
    changes: [
      {
        kind: 'Neu',
        title: 'Ein Pausentag pro Woche',
        text: 'Wer an allen sieben Tagen Zeit hat, bekommt einen freien Tag. Der Wochenumfang steigt außerdem höchstens um etwa 10 % gegenüber der Woche davor.',
      },
      {
        kind: 'Neu',
        title: 'Player schreibt Geschwindigkeit und Strecke mit',
        text: 'Fahrten aus dem Player lassen sich direkt zu Strava hochladen (einschaltbar im Profil).',
      },
      {
        kind: 'Besser',
        title: 'Zeit ändern gilt für die nächsten 10 Tage',
        text: 'Wenn du die Zeit in der laufenden Woche änderst, rechnet der Plan die nächsten 10 Tage neu.',
      },
    ],
  },
  {
    date: '2026-10-30',
    changes: [
      {
        kind: 'Neu',
        title: 'Einschätzung auch für lockere Fahrten',
        text: 'Bei Grundlagenfahrten zeigt eine Kurve über dem Zielbereich, wie gleichmäßig du gefahren bist.',
      },
      {
        kind: 'Besser',
        title: 'Genauerer Belastungscheck',
        text: '"Zu viel" bezieht sich jetzt darauf, was du in letzter Zeit gewohnt bist, nicht nur auf den Plan.',
      },
    ],
  },
  {
    date: '2026-10-27',
    changes: [
      {
        kind: 'Neu',
        title: 'Mehr Abwechslung',
        text: '16 neue Workouts. Der Plan wechselt sie ab, und schon die Grundlage hat harte Reize und lockere Tage mit Einlagen.',
      },
    ],
  },
  {
    date: '2026-10-26',
    changes: [
      {
        kind: 'Neu',
        title: 'Trainer per Bluetooth',
        text: 'Im Player: ERG-Modus, Live-Werte und Aufzeichnung als .fit-Datei.',
      },
      {
        kind: 'Neu',
        title: 'Rampentest statt 20-Minuten-Test',
        text: 'Deine FTP kommt aus dem Rampentest und lässt sich direkt übernehmen.',
      },
      {
        kind: 'Neu',
        title: '"Überrasch mich"',
        text: 'Ein zufälliges Workout passend zur Zeit des Tages.',
      },
      {
        kind: 'Besser',
        title: 'Der Plan wird über die Phasen härter',
        text: 'Die Intensität steigt von Grundlage bis Spitze, bei Ultras gibt es mehr Reize.',
      },
    ],
  },
  {
    date: '2026-10-25',
    changes: [
      {
        kind: 'Neu',
        title: 'Ziele ohne Event',
        text: 'FTP steigern, Ausdauer, fit bleiben oder schneller am Berg – der Plan hat dann kein Enddatum.',
      },
      {
        kind: 'Neu',
        title: 'Bikepacking und mehrere Events',
        text: 'Bikepacking ist eine eigene Event-Art, entspannter als ein Ultra-Rennen. Weitere Events trägst du im Profil ein, der Plan arbeitet der Reihe nach auf alle hin. Nach einem Event gibt es drei Tage Ausrollen.',
      },
      {
        kind: 'Neu',
        title: 'Als App auf den Home-Bildschirm',
        text: 'Im Profil steht, wie du quaelmich auf dem Handy wie eine App ablegst.',
      },
      {
        kind: 'Besser',
        title: 'Bessere Intervall-Erkennung',
        text: 'Intervalle werden auch mitten in der Fahrt gefunden, Stillstand an der Ampel zählt nicht als 0 Watt.',
      },
      {
        kind: 'Besser',
        title: 'Abhaken nur bei passenden Fahrten',
        text: 'Automatisch abgehakt werden nur Rollenfahrten, die zum Workout passen. Draußen ordnest du selbst zu.',
      },
    ],
  },
  {
    date: '2026-10-24',
    version: '0.9.0',
    changes: [
      {
        kind: 'Neu',
        title: 'Beta-Stempel und Feedback',
        text: 'Der Stempel zeigt die Version. Der Feedback-Knopf unten rechts erreicht mich direkt.',
      },
      {
        kind: 'Neu',
        title: 'Eigene Workouts bauen',
        text: 'Im Workout-Builder bauen, ändern und löschen.',
      },
      {
        kind: 'Neu',
        title: 'Einschätzung der letzten 7 Tage',
        text: 'Zu wenig, auf Kurs, etwas viel oder zu viel – oben im Plan. Dazu kommt, wie genau du die Intervalle getroffen hast.',
      },
      {
        kind: 'Neu',
        title: 'Konto und Daten in deiner Hand',
        text: 'Im Profil: alle Daten herunterladen oder das Konto löschen.',
      },
      {
        kind: 'Neu',
        title: 'Zeit pro Woche und Pausen',
        text: 'Zeit für einzelne Wochen ändern, ohne deine normale Verfügbarkeit anzufassen. Ausgefallene Einheiten gibst du mit Grund an, der Plan kann pausieren.',
      },
      {
        kind: 'Neu',
        title: 'Eigene Leistungszonen und FTP-Hinweis',
        text: 'Eigene Zonen im Profil. Im Plan weist ein Hinweis auf eine vermutlich zu niedrige FTP hin.',
      },
    ],
  },
  {
    date: '2026-10-22',
    changes: [
      {
        kind: 'Neu',
        title: 'Workout-Player',
        text: 'Workouts direkt in der App fahren.',
      },
      {
        kind: 'Neu',
        title: 'Anderes Training wählen',
        text: 'Das Workout des Tages lässt sich gegen jedes Bibliotheks-Workout tauschen.',
      },
      {
        kind: 'Neu',
        title: 'Registrierung mit Einladung',
        text: 'quaelmich ist in der Beta nur mit Einladungscode offen.',
      },
    ],
  },
  {
    date: '2026-10-21',
    changes: [
      {
        kind: 'Neu',
        title: 'Strava verbinden',
        text: 'Strava-Fahrten kommen in den Plan, Werte wie Maximalpuls schlägt quaelmich vor.',
      },
      {
        kind: 'Neu',
        title: 'Training nach Puls',
        text: 'Wer ohne Wattmesser fährt, wählt den Puls-Modus mit Pulszonen bei jedem Abschnitt.',
      },
      {
        kind: 'Neu',
        title: '"Heute lieber anders?"',
        text: 'Leichter, härter, kürzer oder länger – und jederzeit zurück zum Original.',
      },
      {
        kind: 'Neu',
        title: 'Fortschritt im Plan',
        text: 'Balken vom Start bis zum Event, nach Phasen gefärbt, mit Countdown.',
      },
    ],
  },
  {
    date: '2026-10-20',
    changes: [
      {
        kind: 'Neu',
        title: 'Der Start der Beta',
        text: 'Trainingsplan fürs Event, Anbindung an intervals.icu und der Vergleich von geplant und gefahren.',
      },
    ],
  },
]
