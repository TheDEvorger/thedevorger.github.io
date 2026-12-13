import {isApprovedContent, laboratoryIndex} from './content.mjs';
import {renderMarkdown} from './markdown.mjs';

export const CONTENT_MESSAGES = {
  en:{journeyTitle:'Engineering journey', cvTitle:'Curriculum vitae', cvPrint:'Print / save as PDF', cvPdf:'Open approved PDF', laboratoryTitle:'Laboratory · Articles and experiments', glyphTitle:'Canonical glyphs', principlesTitle:'Design philosophy', contentSource:'Approved source', contentFallback:'Translation unavailable. Source language:', contentUpdated:'Updated', contentDemo:'Run sandboxed demo', contentDemoNote:'This demo contacts its separate host only when opened. Scripts run in an isolated sandbox.', contentVersion:'Source version', contentTransliteration:'Transliteration', contentCareer:'Career', contentEducation:'Education', contentOngoing:'Ongoing', contentArticle:'Article', contentExperiment:'Experiment', contentConcept:'Concept', contentPrototype:'Prototype', contentActive:'Active', contentReleased:'Released', contentArchived:'Archived', contentLangEn:'English', contentLangTr:'Turkish', contentLangDe:'German'},
  tr:{journeyTitle:'Mühendislik yolculuğu', cvTitle:'Özgeçmiş', cvPrint:'Yazdır / PDF olarak kaydet', cvPdf:'Onaylı PDF dosyasını aç', laboratoryTitle:'Laboratuvar · Makaleler ve deneyler', glyphTitle:'Kanonik glifler', principlesTitle:'Tasarım felsefesi', contentSource:'Onaylı kaynak', contentFallback:'Çeviri bulunmuyor. Kaynak dili:', contentUpdated:'Güncelleme', contentDemo:'Sandbox içindeki demoyu çalıştır', contentDemoNote:'Demo yalnızca açıldığında ayrı sunucusuna bağlanır. Betikler yalıtılmış sandbox içinde çalışır.', contentVersion:'Kaynak sürümü', contentTransliteration:'Transliterasyon', contentCareer:'Kariyer', contentEducation:'Eğitim', contentOngoing:'Devam ediyor', contentArticle:'Makale', contentExperiment:'Deney', contentConcept:'Konsept', contentPrototype:'Prototip', contentActive:'Aktif', contentReleased:'Yayımlandı', contentArchived:'Arşivlendi', contentLangEn:'İngilizce', contentLangTr:'Türkçe', contentLangDe:'Almanca'},
  de:{journeyTitle:'Werdegang im Engineering', cvTitle:'Lebenslauf', cvPrint:'Drucken / als PDF speichern', cvPdf:'Freigegebene PDF öffnen', laboratoryTitle:'Labor · Artikel und Experimente', glyphTitle:'Kanonische Glyphen', principlesTitle:'Gestaltungsprinzipien', contentSource:'Freigegebene Quelle', contentFallback:'Keine Übersetzung verfügbar. Originalsprache:', contentUpdated:'Aktualisiert', contentDemo:'Demo in der Sandbox starten', contentDemoNote:'Die Demo kontaktiert ihren separaten Host erst beim Öffnen. Skripte laufen in einer isolierten Sandbox.', contentVersion:'Quellversion', contentTransliteration:'Transliteration', contentCareer:'Beruflicher Werdegang', contentEducation:'Ausbildung', contentOngoing:'Laufend', contentArticle:'Artikel', contentExperiment:'Experiment', contentConcept:'Konzept', contentPrototype:'Prototyp', contentActive:'Aktiv', contentReleased:'Veröffentlicht', contentArchived:'Archiviert', contentLangEn:'Englisch', contentLangTr:'Türkisch', contentLangDe:'Deutsch'}
};

/** Only parser-produced bundles enter the DOM. Empty mounts stay hidden, and
 * demos cannot contact an external host before the user opens a disclosure. */
export function renderApprovedContent(mounts, content, {locale = 'en', translate} = {}) {
  if (!isApprovedContent(content) || !Object.hasOwn(CONTENT_MESSAGES, locale)) throw new TypeError('Expected validated approved content');
  for (const root of Object.values(mounts)) if (root?.ownerDocument?.location && content.laboratory.some(item => item.type === 'demo' && new URL(item.demoUrl).origin === root.ownerDocument.location.origin)) throw new TypeError('Demo must use a separate origin');
  const t = translate ?? (key => CONTENT_MESSAGES[locale][key]);
  for (const [kind, root] of Object.entries(mounts)) {
    if (!root) continue;
    const doc = root.ownerDocument;
    const node = (tag, value, className) => {
      const el = doc.createElement(tag);
      if (value !== undefined) el.textContent = value;
      if (className) el.className = className;
      return el;
    };
    const link = (label, href) => {
      const el = node('a', label); el.href = href; el.target = '_blank'; el.rel = 'noopener noreferrer';
      return el;
    };
    const sourceLink = item => link(t('contentSource'), item.sourceUrl);
    const heading = key => node('h2', t(key));
    const localizedDate = value => new Intl.DateTimeFormat(locale, {dateStyle:'medium', timeZone:'UTC'}).format(new Date(value));
    root.replaceChildren();
    root.hidden = true;
    if (kind === 'journey' && content.journey.length) {
      root.append(heading('journeyTitle'));
      const list = node('ol', undefined, 'journey-list');
      for (const item of content.journey) {
        const li = node('li');
        li.append(node('p', t(item.type === 'career' ? 'contentCareer' : 'contentEducation'), 'micro'), node('h3', item.titles[locale]), node('p', item.descriptions[locale]), node('p', `${localizedDate(item.start)} – ${item.end ? localizedDate(item.end) : t('contentOngoing')}`, 'micro'), sourceLink(item));
        list.append(li);
      }
      root.append(list);
    } else if (kind === 'cv' && content.cv) {
      const cv = content.cv;
      root.setAttribute('data-print-cv', ''); root.classList.add('cv-content');
      root.append(heading('cvTitle'), node('h3', cv.titles[locale]), node('p', cv.summaries[locale]));
      for (const section of cv.sections) root.append(node('h3', section.headings[locale]), node('p', section.texts[locale]));
      const print = node('button', t('cvPrint')); print.type = 'button';
      print.addEventListener('click', () => doc.defaultView.print());
      root.append(print);
      if (cv.pdfs[locale]) root.append(link(t('cvPdf'), cv.pdfs[locale]));
      root.append(sourceLink(cv));
    } else if (kind === 'laboratory' && content.laboratory.length) {
      root.append(heading('laboratoryTitle'));
      const list = node('div', undefined, 'laboratory-list');
      for (const item of laboratoryIndex(content, locale)) {
        const article = node('article'); article.id = `laboratory-${item.slug}`;
        article.append(node('h3', item.titles[locale]), node('p', item.summaries[locale]), node('p', `${t(item.type === 'article' ? 'contentArticle' : 'contentExperiment')} · ${t(`content${item.status[0].toUpperCase()}${item.status.slice(1)}`)}`, 'micro'));
        if (item.updatedAt) article.append(node('p', `${t('contentUpdated')}: ${localizedDate(item.updatedAt)}`, 'micro'));
        if (item.type === 'article') {
          const details = node('details'); details.append(node('summary', item.titles[locale]));
          if (item.fallback) details.append(node('p', `${t('contentFallback')} ${t(`contentLang${item.contentLocale[0].toUpperCase()}${item.contentLocale.slice(1)}`)}`, 'micro'));
          const markdown = node('div', undefined, 'markdown'); markdown.lang = item.contentLocale;
          let rendered = false;
          details.addEventListener('toggle', () => {
            if (!details.open || rendered) return;
            renderMarkdown(markdown, item.content[item.contentLocale], {name:item.repositoryFullName.split('/')[1]});
            rendered = true;
          });
          details.append(markdown); article.append(details);
        } else {
          article.append(node('p', t('contentDemoNote'), 'micro'));
          const details = node('details'); details.append(node('summary', t('contentDemo')));
          details.addEventListener('toggle', () => {
            const prior = details.querySelector('iframe');
            if (!details.open) { prior?.remove(); return; }
            if (prior) return;
            const frame = node('iframe'); frame.title = item.titles[locale];
            frame.setAttribute('sandbox', 'allow-scripts'); frame.referrerPolicy = 'no-referrer';
            frame.setAttribute('allow', "camera 'none'; microphone 'none'; geolocation 'none'; payment 'none'; clipboard-write 'none'");
            frame.src = item.demoUrl; frame.loading = 'lazy'; frame.width = '640'; frame.height = '360';
            details.append(frame);
          });
          article.append(details);
        }
        article.append(sourceLink(item)); list.append(article);
      }
      root.append(list);
    } else if (kind === 'glyphs' && content.glyphs.length) {
      root.append(heading('glyphTitle'));
      const list = node('ul', undefined, 'glyph-list');
      for (const item of content.glyphs) {
        const li = node('li');
        const image = node('img'); image.src = item.asset; image.alt = item.names[locale]; image.width = 96; image.height = 96; image.loading = 'lazy';
        li.append(image, node('h3', item.names[locale]), node('p', `${t('contentTransliteration')}: ${item.transliteration}`), node('p', `${t('contentVersion')}: ${item.version}`, 'micro'), sourceLink(item)); list.append(li);
      }
      root.append(list);
    } else if (kind === 'principles' && content.principles.length) {
      root.append(heading('principlesTitle'));
      for (const item of content.principles) root.append(node('h3', item.titles[locale]), node('p', item.descriptions[locale]), sourceLink(item));
    }
    root.hidden = root.childElementCount === 0;
    if (kind === 'cv' && !content.cv) { root.removeAttribute('data-print-cv'); root.classList.remove('cv-content'); }
  }
}
