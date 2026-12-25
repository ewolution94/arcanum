<script lang="ts">
  /* The explainer the whole app is built around: what happens, what the server holds, and — the
     part that is not reassuring — what browser encryption cannot do for you. */
  import { t, locale } from '../lib/i18n.svelte.ts';
  import { router } from '../lib/router.svelte.ts';
  import Steps from './Steps.svelte';

  const EN = {
    h1: 'How Arcanum works',
    lead:
      'Short version: the secret is locked in your browser, the key never reaches us, and the first open deletes it. The long version is below, including the part that is not reassuring.',
    short: 'In short',
    holds: 'What the server holds, and what it never sees',
    does: 'It holds',
    doesnt: 'It never sees',
    doesList: ['The locked block of bytes', 'The random IV it was locked with', 'The date it dies', 'Whether it has been opened'],
    doesntList: [
      'The key, or the passphrase',
      'The secret itself, at any moment',
      'What you called it, or who you sent it to',
      "Your reader's address, beyond serving them the page",
    ],
    hashH: 'Why the link has a # in it',
    hash:
      'Everything after the # in a web address is the fragment, and browsers keep it to themselves: it is not in the request, so it is not in our logs, our database or any backup. That is where the key rides. It is also why nothing here can send the link for you — the moment we handled the whole link, we would be handling the key.',
    passH: 'The passphrase, when you add one',
    pass:
      "The link's key and your passphrase both feed the key that actually opens the secret, so neither one alone is enough. Send the link by mail and the passphrase by another route, and a forwarded mail opens nothing. Its salt rides in the link too, so the server holds no part of either half.",
    limitH: 'What this does not protect you from',
    limit:
      'We serve you the JavaScript that does the locking. A server that someone has tampered with could serve different JavaScript, and that code could keep a copy. Browser encryption protects your secret from us reading it, from a backup, and from whoever takes the disk; it cannot protect you from the page itself being replaced. Every tool of this kind, yopass included, sits in exactly this spot, and anyone who tells you otherwise is selling something.',
    againH: 'If the line drops while it opens',
    again:
      'The first open takes the locked block off the disk in the same step. Should the answer never arrive, the very page that asked can ask once more: until it confirms, and for a minute at most, the server keeps that block in its memory, for that page alone. Anyone else with the link finds nothing from the first press on.',
    sweepH: 'A secret nobody opens',
    sweep:
      'It is swept at its deadline, and an hour, a day or a week is all you get. The page a late reader lands on is the same whether the link was opened or simply ran out, so nobody can use it to work out which happened.',
    whoH: 'Who can make one',
    who: 'Only the owner of this site, who signs in through Cloudflare Access. Opening a secret needs nothing at all: whoever holds the link, holds it.',
  };

  const DE: typeof EN = {
    h1: 'Wie Arcanum funktioniert',
    lead:
      'Kurz: Das Geheimnis wird in deinem Browser verschlossen, der Schlüssel erreicht uns nie, und das erste Öffnen löscht es. Die lange Fassung steht unten — auch der Teil, der nicht beruhigend ist.',
    short: 'Kurz gesagt',
    holds: 'Was der Server hält, und was er nie sieht',
    does: 'Er hält',
    doesnt: 'Er sieht nie',
    doesList: [
      'Den verschlossenen Block aus Bytes',
      'Den zufälligen IV, mit dem verschlossen wurde',
      'Das Datum, an dem er stirbt',
      'Ob schon geöffnet wurde',
    ],
    doesntList: [
      'Den Schlüssel oder die Passphrase',
      'Das Geheimnis selbst, zu keinem Zeitpunkt',
      'Wie du es genannt hast oder an wen es ging',
      'Die Adresse der lesenden Person, über das Ausliefern der Seite hinaus',
    ],
    hashH: 'Warum im Link ein # steht',
    hash:
      'Alles hinter dem # einer Adresse ist das Fragment, und Browser behalten es für sich: Es steht nicht in der Anfrage, also nicht in unseren Logs, nicht in der Datenbank und in keinem Backup. Dort reist der Schlüssel. Deshalb kann hier auch nichts den Link für dich verschicken — sobald wir den ganzen Link anfassen, fassen wir den Schlüssel an.',
    passH: 'Die Passphrase, wenn du eine setzt',
    pass:
      'Der Schlüssel aus dem Link und deine Passphrase fließen beide in den Schlüssel, der das Geheimnis wirklich öffnet: keiner von beiden reicht allein. Den Link per Mail, die Passphrase auf einem anderen Weg — und eine weitergeleitete Mail öffnet nichts. Das Salt reist ebenfalls im Link, der Server hält also von keiner der beiden Hälften etwas.',
    limitH: 'Wovor dich das nicht schützt',
    limit:
      'Wir liefern dir das JavaScript, das verschließt. Ein Server, an dem jemand manipuliert hat, könnte anderes JavaScript ausliefern, und dieser Code könnte eine Kopie behalten. Verschlüsselung im Browser schützt dein Geheimnis davor, dass wir es lesen, vor einem Backup und vor dem, der die Platte mitnimmt; sie schützt dich nicht davor, dass die Seite selbst ausgetauscht wird. Jedes Werkzeug dieser Art, yopass eingeschlossen, steht genau an dieser Stelle — und wer etwas anderes behauptet, will dir etwas verkaufen.',
    againH: 'Wenn beim Öffnen die Verbindung abreißt',
    again:
      'Das erste Öffnen nimmt den verschlossenen Block im selben Schritt von der Platte. Kommt die Antwort nie an, kann genau die Seite, die gefragt hat, noch einmal fragen: Bis sie bestätigt, höchstens aber eine Minute lang, behält der Server den Block im Arbeitsspeicher, nur für diese Seite. Alle anderen mit dem Link finden ab dem ersten Druck nichts mehr.',
    sweepH: 'Ein Geheimnis, das niemand öffnet',
    sweep:
      'Es wird an seiner Frist weggeräumt, und mehr als eine Stunde, einen Tag oder eine Woche gibt es nicht. Die Seite, auf der eine zu späte Leserin landet, ist dieselbe, ob der Link geöffnet wurde oder einfach abgelaufen ist — daran lässt sich also nichts ablesen.',
    whoH: 'Wer eines machen kann',
    who: 'Nur die Betreiberin dieser Seite, angemeldet über Cloudflare Access. Zum Öffnen braucht es gar nichts: Wer den Link hat, hat es.',
  };

  const c = $derived(locale() === 'de' ? DE : EN);
</script>

<main class="main">
  <article class="doc">
    <h1>{c.h1}</h1>
    <p class="lead">{c.lead}</p>

    <h2>{c.short}</h2>
    <Steps />

    <h2>{c.holds}</h2>
    <div class="two">
      <div>
        <h3>{c.does}</h3>
        <ul>
          {#each c.doesList as item}<li>{item}</li>{/each}
        </ul>
      </div>
      <div>
        <h3>{c.doesnt}</h3>
        <ul>
          {#each c.doesntList as item}<li>{item}</li>{/each}
        </ul>
      </div>
    </div>

    <h2>{c.hashH}</h2>
    <p>{c.hash}</p>

    <h2>{c.passH}</h2>
    <p>{c.pass}</p>

    <h2>{c.limitH}</h2>
    <p>{c.limit}</p>

    <h2>{c.againH}</h2>
    <p>{c.again}</p>

    <h2>{c.sweepH}</h2>
    <p>{c.sweep}</p>

    <h2>{c.whoH}</h2>
    <p>{c.who}</p>

    <div class="row" style="margin-top:22px">
      <ewo-button variant="quiet" onclick={() => router.go('/')}>{t('nav.new')}</ewo-button>
    </div>
  </article>
</main>
