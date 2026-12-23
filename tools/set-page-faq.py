"""Puts a FAQ (the shared accordion: assets/css/pi-accordion.css + assets/js/pi-accordion.js) on a page.
If the page already has a <section class="pi-faq"> it is replaced, otherwise the section is inserted before </article>.
The section gets the class pi-faq--keep so the model view of the series pages (pg-product.css) does not hide it.
Questions and answers below are the client's own text (pasted 2026-12-22); numbering ("Q1.") is dropped, the accordion numbers items.

  python tools/set-page-faq.py <page key|all> [--dry]
  keys: office, shredders, counters, sorters, powertools, regulators, cutting, welding (in this file)
        and the keys in tools/faq-text.txt (welding_hub, airless_hub, home, spray_hub, pneumatic, hydraulic,
        electric_series, electric_guns, tanks, service, airbrush, legacy, evolution). Client text lives in faq-text.txt.
"""
import html, re, sys, os

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'pilotindia-clone')

FAQ = {
    'office': ('office/index.html', [
        ("Do I need a note counting machine, a currency sorter machine or a paper shredder?", "Choose a note counting machine to count cash fast and detect fake notes. Choose the PILOT-2101 currency sorter to count, check, sort and batch notes. Choose a paper shredder to destroy confidential papers, credit cards and CDs. Many offices use a currency counter and a paper shredder together."),
        ("Can a cash counting machine handle heavy daily use?", "Yes. Pilot's counters are built for high-volume use over long hours. For stapled or banded bundles, the CBT-30 table top and CBF-30 floor standing bundle counters count 100 notes in about 4 seconds."),
        ("Which businesses use a currency counting machine?", "Retail stores, corporate and commercial offices, banks and financial institutions, government financial bodies, religious establishments such as temples, and transport and logistics firms. Any business that handles a lot of cash can count faster and check for fake notes with one."),
        ("How can I keep my cash counting machine accurate?", "Arrange notes neatly before counting, take out badly folded or damaged notes, and clean and maintain the machine regularly. Pilot's C-10 and CV-70 also flag double and half notes during the count, with an alert on screen and by voice."),
        ("Does an office paper shredder from Pilot come with a warranty?", "Yes. All Pilot paper shredders have a 12-month carry-in warranty, from the PILOT-12 CC (12-Sheet Cross Cut) to the heavy duty models. For details on paper shredders, currency counters and sorter, email sales@pilotindia.com or call +91 22 6604 7000."),
    ]),
    'shredders': ('pages/paper-shredders.html', [
        ("Which security level do I need in a paper shredder machine?", "Pick by how sensitive your papers are. Strip-cut models make 3.9–4 mm strips (level 2). Cross-cut models make small pieces such as 4 x 33 mm (level 3). The micro-cut PILOT-08 MC makes 2 x 12 mm pieces (level 4), the highest security in the range."),
        ("How many sheets should a paper shredder machine for office use take?", "Match it to your volume: 12 sheets (PILOT-12 CC) for homes and small offices, 15–16 sheets for a deskside office paper shredder, 22–26 sheets for EDP models, and 28–35 sheets with an 80 L bin for heavy duty use."),
        ("Can a paper destroyer machine shred staples, credit cards and CDs?", "Yes. Every Pilot shredder handles paper, credit cards, staples and U-pins, and all models except the micro-cut PILOT-08 MC also shred CDs. So there is no need to remove staples or pins first."),
        ("How long can paper shredders run without a break?", "It depends on the model's duty cycle. The PILOT-12 CC runs 3 minutes on, then rests 30 minutes. Deskside 16-sheet models run 10 minutes on, 20 off; EDP models 20 on, 30 off; heavy duty 28 CC and 35 SC models 30 on, 30 off."),
        ("What affects the paper shredder machine price?", "Sheet capacity, cut type, bin size (16.8 L to 80 L), duty cycle and features such as sleep mode, photocell sensor and anti-static design. Every model carries a 12-month warranty. Send an enquiry for current prices on the shredder machine you need."),
    ]),
    'counters': ('pages/currency-counters.html', [
        ("What is the best note counting machine for my business?", "It depends on what you count. The C-10 UV/MG suits single-denomination counting. The CV-70 UV/MG/IR counts mixed notes and shows the total value. For stapled or banded bundles, choose the CBT-30 table top or CBF-30 floor standing bundle counter."),
        ("How does a currency counting machine detect fake notes?", "It checks each note with infrared, ultraviolet and magnetic sensors as it counts. When a note fails, Pilot's C-10 and CV-70 stop and alert you on screen, by voice and with an error code. They also flag double and half notes; the CV-70 adds chained and damaged notes."),
        ("Mixed value or single value: which cash counting machine should I buy?", "Buy the C-10 UV/MG if you count one denomination at a time; it is a manual value counter. Buy the CV-70 UV/MG/IR if you count mixed notes: it totals the value across denominations and sorts by the first note, with front TFT and side LED screens."),
        ("Can a money counter machine be updated for new notes?", "The CV-70 UV/MG/IR supports software updates for new banknotes, so it can keep up when new notes are issued. For other models, ask Pilot's sales desk at sales@pilotindia.com about update options before you buy."),
        ("What affects the currency counting machine price?", "Mainly the counter type and its features: single or mixed value counting, sensors, display, software updates for new notes, or a vacuum bundle counter. Send an enquiry or call +91 22 6604 7000 for current prices."),
    ]),
    'sorters': ('pages/currency-sorters.html', [
        ("What is the difference between a note sorter machine and a note counting machine?", "A counter counts notes and flags fakes. A sorter also checks every note with image sensors and separates accepted and rejected notes into different pockets. Choose the PILOT-2101 sorter for banks, temples and donation centres, or a Pilot C-10 or CV-70 counter for counting."),
        ("How does a currency sorter machine sort notes?", "Notes go into a 500-note hopper, and the sensors check them one by one. Accepted notes stack in a 200-note pocket, while rejected notes go to a separate 100-note reject pocket, so suspect notes never mix with good ones."),
        ("Which sensors does the PILOT-2101 use?", "Light, spectrum and IR image sensors, IR and UV optical checks, magnetic and fluorescence detection, metal thread and serial number detection, digital encoding and multipoint thickness measurement. FPGA+ and multi-core DSP processing run the checks."),
        ("Can a cash counting and sorting machine connect to a PC?", "The PILOT-2101 can, through its RS-232 serial port. It runs on 220 V ±10% at 90 W or less, measures 300 x 300 x 360 mm and weighs about 18 kg, so it fits on a standard counter."),
        ("Which currencies can the note counting and sorting machine handle?", "Currencies are set as per your requirement, and Pilot lists INR, USD, EUR and GBP among them. Send an enquiry or call +91 22 6604 7000 and tell Pilot which currencies you handle."),
    ]),
    'powertools': ('pages/power-tools.html', [
        ("What can I use the HG-25 heat gun for?", "Use it for car wrapping, paint stripping, tube bending and shrink packaging. The HG-25 heat gun reaches 220 to 650 °C, has dual speed settings and runs on 220 to 240 V. Overheat protection helps protect the tool during longer jobs."),
        ("How is a hot air gun different from a hair dryer?", "A hot air gun runs far hotter. A hair dryer gives warm air for drying hair, while the Pilot HG-25 reaches 220 to 650 °C, enough to soften paint, shrink film and bend plastic tube. Never point a heat gun at hair or skin."),
        ("Can the HG-25 be used as a shrink wrap heat gun?", "Yes. Shrink packaging is one of the HG-25's listed uses. Start on the lower setting, keep the gun moving across the film so it shrinks evenly, and increase the heat only if needed. Overheat protection guards the motor and element during long packing runs."),
        ("Can an electric air blower also work as a vacuum?", "Yes, an electric air blower can also be used for light vacuuming; however, this function is not recommended for heavy-duty use. The vacuum mode is suitable only for soft, lightweight debris. Avoid vacuuming hard particles, as they may damage the fan. Pilot BL-25 and BL-26VS are primarily designed for blowing applications. Both models deliver an airflow of 120 CFM at 16,000 RPM on a 220 V power supply, making them suitable for automotive, workshop, household and industrial cleaning applications."),
        ("Which electric blower should I choose: BL-25 or BL-26VS?", "Choose the BL-25 (600 W, 1.45 kg) for general single speed blowing. Choose the BL-26VS (1.65 kg) if you want variable speed control to lower the airflow for delicate jobs. Pilot power tools carry a manufacturer's warranty, and genuine spare parts are available."),
    ]),
    'regulators': ('pages/gas-regulators.html', [
        ("Single stage or two stage: which welding gas regulator do I need?", "A single stage gas regulator cuts pressure in one step and suits most welding, cutting, brazing and heating work; you may need to readjust it as the cylinder empties. A two stage regulator holds a steadier output. Pilot makes single stage regulators."),
        ("What does an oxy acetylene regulator do?", "It lowers the high pressure in the gas cylinder to a steady working pressure for the torch. A diaphragm and springs hold the outlet steady, which gives a stable flame. Pilot's oxygen version takes up to 150 bar inlet; the acetylene version up to 25 bar."),
        ("Can I use an oxygen regulator in place of an acetylene gas regulator?", "No. Fit the oxygen version to the oxygen cylinder and the acetylene version to the dissolved acetylene cylinder. They have different pressure ranges: up to 10 bar outlet for oxygen and up to 1.5 bar for acetylene."),
        ("Should I choose a single gauge or double gauge regulator?", "Choose the single gauge GRO-SSSG for basic use or the double gauge GRO-SSDG to read both cylinder and outlet pressure. On the double gauge, the outlet gauge reads 0–10 bar on the oxygen version and 0–1.5 bar on the acetylene version."),
        ("Which gases can Pilot regulators be used with?", "The oxygen version also suits nitrogen, argon, hydrogen, air, helium and nitrous oxide, and the catalogue lists CO₂ and argon models. Pilot regulators are used for welding, cutting, brazing, heating, purging, process control and beverages. Call +91 22 6604 7000 and name your gas."),
    ]),
    'cutting': ('pages/gas-cutting-torches.html', [
        ("How does oxy acetylene cutting work?", "An oxygen and acetylene flame heats the steel, then a jet of oxygen cuts through it. On the GCT-07, acetylene stays at a low 0.1 to 0.2 bar while oxygen pressure rises from 1.5 to 4.5 bar with nozzle size."),
        ("Which GCT-07 nozzle should I choose?", "Match the nozzle to the steel thickness: 1/32\" (1.5 bar oxygen) for 6 mm, 3/64\" (2 bar) for 12 mm, 1/16\" (3 bar) for 50 mm, 5/64\" (4 bar) for 100 mm, 3/32\" (4 bar) for 150 mm and 1/8\" (4.5 bar) for 300 mm."),
        ("How thick can an oxy fuel cutting torch cut?", "The GCT-07 cuts mild steel up to 300 mm (12 inches) with its largest 1/8\" nozzle. Smaller nozzles handle thinner steel, from 6 mm upwards, at lower oxygen pressure. It works at both high and low pressures."),
        ("Do cutting torches need a flashback arrestor?", "Fitting one on each gas line adds protection against flashback. Pilot's FBA-25 arrestors have a pressure-sensitive non-return valve and heat-quenching bush: blue for oxygen (up to 15 bar) and red for acetylene (up to 1.5 bar). GCT-07 hose connectors also have a non-return valve."),
        ("What else do I need to use the GCT-07 oxy acetylene cutting torch?", "Oxygen and acetylene cylinders, each with a regulator, plus hoses and flashback arrestors. Pilot makes single stage regulators for both gases and gas welding torches for the same set. Send an enquiry on the website or call +91 22 6604 7000 for a quote."),
    ]),
    'welding': ('pages/gas-welding-brazing-torches.html', [
        ("What gas pressure should I set on a gas welding torch?", "On Pilot gas welding torches, set oxygen and acetylene to 0.14 kg/cm² for nozzles 0 to 5, 0.28 kg/cm² for nozzles 7 to 13, and 0.42 kg/cm² for nozzles 18 and 25. The GT 18 uses 0.14 kg/cm² for both gases."),
        ("How do I choose the right gas welding nozzle?", "Match the nozzle to the mild steel thickness. On Standard gas torches, nozzle no. 0 suits 0.6 mm, no. 3 suits 2.1 mm, no. 10 suits 3.9 mm and no. 25 suits 8 mm. The GT 18 comes with 1 mm and 1.2 mm tips as standard."),
        ("What is the difference between brazing and oxy acetylene welding?", "Welding melts the edges of the base metal so they fuse together. Brazing melts only a filler metal at a lower heat, which flows into the joint and bonds the parts without melting them. Pilot gas welding torches can be used for both."),
        ("Which welding torch should I choose?", "Choose by metal thickness and fitting. The GT 18 Detachable, with backfire safety, suits 0.5 to 3 mm plates. Standard torches, in detachable or swage versions, cover 0.6 to 8 mm mild steel. All have nylon sealed valves."),
        ("What affects the welding torch price?", "The torch type (GT 18, Standard or Premium), detachable or swage fitting, and the tips you need. For a complete gas welding set, add Pilot oxygen and acetylene regulators. Send an enquiry or call +91 22 6604 7000 for current prices."),
    ]),
}

def load_text(path=None):
    """Reads tools/faq-text.txt: '@@ key path' starts a page, 'Q ' a question, 'A ' an answer paragraph."""
    path = path or os.path.join(os.path.dirname(os.path.abspath(__file__)), 'faq-text.txt')
    out, key, cur = {}, None, None
    for raw in open(path, encoding='utf8'):
        line = raw.rstrip('\n')
        if not line.strip() or line.startswith('#'):
            continue
        if line.startswith('@@ '):
            _, key, rel = line.split(' ', 2)
            out[key] = (rel, [])
            cur = None
        elif line.startswith('Q '):
            out[key][1].append([line[2:], ''])
        elif line.startswith('A '):
            qa = out[key][1][-1]
            qa[1] = (qa[1] + '\n' + line[2:]) if qa[1] else line[2:]
    return {k: (rel, [tuple(x) for x in qa]) for k, (rel, qa) in out.items()}


# where to insert when a page has no FAQ yet (default: before the last </article>)
ANCHOR = {'home': '</main>'}   # home: after the insights block, not inside its featured card

CHEV = '<span class="pi-acc__chev" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg></span>'


def section(qa):
    items = ''
    for i, (q, a) in enumerate(qa, 1):
        op = False   # every item starts closed (client rule, 2026-12-22)
        items += ('<div class="pi-acc__item" data-slot="accordion-item" data-state="%s"><h3 class="pi-acc__h"><button type="button" class="pi-acc__trigger" data-slot="accordion-trigger" id="pi-acc-t%d" aria-expanded="%s" aria-controls="pi-acc-p%d"><span class="pi-acc__n">%02d</span><span class="pi-acc__q">%s</span>%s</button></h3><div class="pi-acc__panel" data-slot="accordion-content" id="pi-acc-p%d" role="region" aria-labelledby="pi-acc-t%d"%s><div class="pi-acc__inner"><div class="pi-acc__a">%s</div></div></div></div>'
                  % ('open' if op else 'closed', i, 'true' if op else 'false', i, i, html.escape(q, quote=False), CHEV, i, i,
                     '' if op else ' inert', ''.join('<p>%s</p>' % html.escape(x, quote=False) for x in a.split('\n') if x.strip())))
    return ('<section class="pi-faq pi-faq--keep" id="faq"><div class="pi-faq__wrap"><div class="pi-faq__side"><h2 class="pi-faq__h">FAQs</h2></div>'
            '<div class="pi-acc" data-slot="accordion" data-type="single">' + items + '</div></div></section>')


def apply(key, dry):
    rel, qa = FAQ[key]
    p = os.path.normpath(os.path.join(ROOT, rel))
    s = open(p, encoding='utf8', newline='').read()
    sec = section(qa)
    i = s.find('<section class="pi-faq')
    if i >= 0:
        j = s.index('</section>', i) + len('</section>')
        s = s[:i] + sec + s[j:]
        how = 'replaced'
    else:
        anchor = ANCHOR.get(key, '</article>')
        k = s.rfind(anchor)
        assert k >= 0, 'no ' + anchor + ' in ' + rel
        if anchor == '</article>':
            ls = s.rfind('\n', 0, k) + 1
            s = s[:ls] + sec + '\n\n' + s[ls:]
        else:
            s = s[:k] + sec + '\n' + s[k:]
        how = 'inserted'
    if 'pi-accordion.css' not in s:
        m = re.search(r'<link rel="stylesheet" href="([^"]*/)?assets/css/pi-footer2\.css[^"]*" />', s)
        assert m, 'no footer css anchor in ' + rel
        pre = m.group(1) or ''
        s = s[:m.start()] + '<link rel="stylesheet" href="%sassets/css/pi-accordion.css?v=2" />\n' % pre + s[m.start():]
    if "data-pi-acc" not in s:   # collapses the closed answers (pi-accordion.css only applies once <html> has this attribute)
        m = re.search(r'<link rel="stylesheet" href="[^"]*pi-accordion\.css[^"]*" />', s)
        s = s[:m.end()] + "\n<script>document.documentElement.setAttribute('data-pi-acc','');</script>" + s[m.end():]
    if 'pi-accordion.js' not in s:
        pre = '../' * rel.count('/')
        k = s.rfind('</body>')
        s = s[:k] + '<script src="%sassets/js/pi-accordion.js?v=1" defer></script>\n' % pre + s[k:]
    if not dry:
        open(p, 'w', encoding='utf8', newline='').write(s)
    print(key, how, rel, '(dry)' if dry else '')


FAQ.update(load_text())


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    dry = '--dry' in sys.argv
    keys = list(FAQ) if (not args or args[0] == 'all') else args
    for k in keys:
        apply(k, dry)
