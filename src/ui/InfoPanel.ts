import { getBodyDetails } from '../data/planetDetails';
import {
  getBodyById,
  getChildrenOfBody,
  SOLAR_SYSTEM_BODIES,
  type CelestialBodyData,
  type CelestialBodyId,
} from '../data/solarSystemData';
import { getLocale, pickText, t } from '../i18n/translations';

export interface InfoPanelCallbacks {
  onClose: () => void;
  onNavigate: (id: CelestialBodyId) => void;
  onToggleSpeak?: (body: CelestialBodyData) => boolean;
  onProfileChange?: (ageYears: number, weightKg: number) => void;
}

const VISITOR_PROFILE_KEY = 'solar-system-visitor-profile';

export interface VisitorProfile {
  ageYears: number;
  weightKg: number;
}

export function readVisitorProfile(): VisitorProfile {
  try {
    const raw = window.localStorage.getItem(VISITOR_PROFILE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<VisitorProfile>;
      const age = Number(parsed.ageYears);
      const weight = Number(parsed.weightKg);
      if (Number.isFinite(age) && age > 0 && Number.isFinite(weight) && weight > 0) {
        return { ageYears: age, weightKg: weight };
      }
    }
  } catch {
    // Ignore storage errors
  }
  return { ageYears: 10, weightKg: 35 };
}

export function computeVisitorStats(
  body: CelestialBodyData,
  profile: VisitorProfile,
): { ageStr: string; weightStr: string; jumpStr: string } | null {
  if (body.surfaceGravityG == null && body.orbitalPeriodYears == null) return null;

  const locale = getLocale();
  let ageStr = '—';
  if (body.orbitalPeriodYears && body.orbitalPeriodYears > 0) {
    const rawAge = profile.ageYears / body.orbitalPeriodYears;
    const formatted =
      rawAge >= 10 ? rawAge.toFixed(0) : rawAge >= 1 ? rawAge.toFixed(1) : rawAge.toFixed(2);
    ageStr = `${formatted} ${t('meYearsUnit', locale)}`;
  }

  let weightStr = '—';
  let jumpStr = '—';
  if (body.surfaceGravityG != null && body.surfaceGravityG > 0) {
    const w = profile.weightKg * body.surfaceGravityG;
    const formattedW = w >= 10 ? w.toFixed(0) : w >= 1 ? w.toFixed(1) : w.toFixed(3);
    weightStr = `${formattedW} ${t('meKgUnit', locale)}`;

    const j = 1 / body.surfaceGravityG;
    if (j >= 10) {
      jumpStr = `${j.toFixed(0)}× ${t('meHigherUnit', locale)}`;
    } else if (j >= 1.05) {
      jumpStr = `${j.toFixed(1)}× ${t('meHigherUnit', locale)}`;
    } else {
      jumpStr = `${j.toFixed(2)}×`;
    }
  }

  return { ageStr, weightStr, jumpStr };
}

type MobileSheetState = 'minimized' | 'compact' | 'expanded';

export class InfoPanel {
  private readonly panelEl: HTMLElement;
  private readonly callbacks: InfoPanelCallbacks;
  private currentBody: CelestialBodyData | null = null;
  private sheetState: MobileSheetState = 'compact';
  private detailsOpen = false;
  private speaking = false;
  private profile: VisitorProfile = readVisitorProfile();

  private touchStartX = 0;
  private touchStartY = 0;
  private touchStartTime = 0;
  private startedInBody = false;
  private isDragging = false;
  private currentDragY = 0;

  constructor(panelEl: HTMLElement, callbacks: InfoPanelCallbacks) {
    this.panelEl = panelEl;
    this.callbacks = callbacks;
    this.bindSwipeGestures();
  }

  private bindSwipeGestures(): void {
    this.panelEl.addEventListener('touchstart', this.onTouchStart, { passive: true });
    this.panelEl.addEventListener('touchmove', this.onTouchMove, { passive: false });
    this.panelEl.addEventListener('touchend', this.onTouchEnd, { passive: true });
    this.panelEl.addEventListener('touchcancel', this.onTouchCancel, { passive: true });
  }

  private onTouchStart = (e: TouchEvent): void => {
    if (window.innerWidth >= 768 || !this.currentBody || e.touches.length !== 1) return;

    const touch = e.touches[0];
    this.touchStartX = touch.clientX;
    this.touchStartY = touch.clientY;
    this.touchStartTime = performance.now();
    this.isDragging = false;
    this.currentDragY = 0;

    const target = e.target as HTMLElement | null;
    this.startedInBody = Boolean(target?.closest('.info-body'));
  };

  private onTouchMove = (e: TouchEvent): void => {
    if (window.innerWidth >= 768 || !this.currentBody || e.touches.length !== 1) return;

    const touch = e.touches[0];
    const dx = touch.clientX - this.touchStartX;
    const dy = touch.clientY - this.touchStartY;

    if (!this.isDragging) {
      if (Math.abs(dy) < 8 || Math.abs(dy) <= Math.abs(dx)) {
        return;
      }

      // Let native vertical scrolling work inside expanded body unless already at top pulling down
      if (this.sheetState === 'expanded' && this.startedInBody) {
        const bodyEl = this.panelEl.querySelector<HTMLElement>('.info-body');
        if (bodyEl && (bodyEl.scrollTop > 0 || dy < 0)) {
          return;
        }
      }

      this.isDragging = true;
      this.panelEl.classList.add('is-dragging');
    }

    e.preventDefault();

    const visualDy =
      dy > 0
        ? Math.min(dy * (this.sheetState === 'minimized' ? 0.25 : 0.85), 180)
        : Math.max(dy * 0.4, -64);

    this.currentDragY = dy;
    this.panelEl.style.transform = `translateY(${visualDy.toFixed(1)}px)`;
  };

  private onTouchEnd = (): void => {
    if (!this.isDragging) return;

    const dy = this.currentDragY;
    const elapsedMs = Math.max(1, performance.now() - this.touchStartTime);
    const vy = dy / elapsedMs;

    this.resetDragVisuals();

    if (dy > 38 || (dy > 20 && vy > 0.35)) {
      if (this.sheetState === 'expanded') {
        this.setSheetState(dy > 130 || vy > 0.85 ? 'minimized' : 'compact');
      } else {
        this.setSheetState('minimized');
      }
      return;
    }

    if (dy < -36 || (dy < -18 && vy < -0.35)) {
      if (this.sheetState === 'minimized') {
        this.setSheetState(dy < -110 ? 'expanded' : 'compact');
      } else if (this.sheetState === 'compact') {
        this.setSheetState('expanded');
      }
    }
  };

  private onTouchCancel = (): void => {
    if (this.isDragging) {
      this.resetDragVisuals();
    }
  };

  private resetDragVisuals(): void {
    this.isDragging = false;
    this.currentDragY = 0;
    this.panelEl.classList.remove('is-dragging');
    this.panelEl.style.transform = '';
  }

  private setSheetState(next: MobileSheetState): void {
    this.sheetState = next;
    this.syncSheetClasses();
  }

  private syncSheetClasses(): void {
    this.panelEl.classList.toggle('is-expanded', this.sheetState === 'expanded');
    this.panelEl.classList.toggle('is-minimized', this.sheetState === 'minimized');
    this.panelEl.classList.toggle('is-details-open', this.detailsOpen);
    const btn = this.panelEl.querySelector<HTMLButtonElement>('.info-expand-btn');
    if (btn) {
      btn.textContent =
        this.sheetState === 'expanded'
          ? t('detailsCollapse', getLocale())
          : t('detailsExpand', getLocale());
    }
  }

  show(body: CelestialBodyData): void {
    const wasOpen = this.panelEl.classList.contains('is-open');
    const isNewBody = this.currentBody?.id !== body.id;
    this.currentBody = body;
    if (!wasOpen) {
      this.sheetState = 'compact';
    }
    if (!wasOpen || isNewBody) {
      this.detailsOpen = false;
    }
    this.resetDragVisuals();
    this.render();
    this.panelEl.classList.add('is-open');
    this.syncSheetClasses();
    this.panelEl.setAttribute('aria-hidden', 'false');
  }

  hide(): void {
    this.currentBody = null;
    this.detailsOpen = false;
    this.resetDragVisuals();
    this.panelEl.classList.remove('is-open', 'is-expanded', 'is-minimized', 'is-details-open');
    this.panelEl.setAttribute('aria-hidden', 'true');
  }

  updateLocale(): void {
    if (this.currentBody) {
      this.render();
      this.syncSheetClasses();
    }
  }

  setSpeakingUI(speaking: boolean): void {
    this.speaking = speaking;
    const btn = this.panelEl.querySelector<HTMLButtonElement>('.info-speak-btn');
    if (btn) {
      const locale = getLocale();
      btn.classList.toggle('is-speaking', speaking);
      btn.setAttribute('aria-pressed', String(speaking));
      btn.textContent = `🔊 ${speaking ? t('voiceStop', locale) : t('voiceSpeak', locale)}`;
    }
  }

  private render(): void {
    const body = this.currentBody;
    if (!body) return;

    const locale = getLocale();
    this.panelEl.style.setProperty('--panel-accent', body.accentColor);
    this.panelEl.replaceChildren();

    const handle = document.createElement('div');
    handle.className = 'info-sheet-handle';
    const grabber = document.createElement('div');
    grabber.className = 'info-sheet-grabber';
    handle.appendChild(grabber);
    handle.addEventListener('click', () => {
      if (this.sheetState === 'expanded') this.setSheetState('compact');
      else if (this.sheetState === 'compact') this.setSheetState('minimized');
      else this.setSheetState('compact');
    });

    // Header
    const header = document.createElement('div');
    header.className = 'info-header';

    const titleWrap = document.createElement('div');
    titleWrap.className = 'info-title-wrap';
    titleWrap.addEventListener('click', () => {
      if (this.sheetState === 'minimized') {
        this.setSheetState('compact');
      }
    });

    const badge = document.createElement('div');
    badge.className = 'info-type-badge';
    const dot = document.createElement('span');
    dot.className = 'info-type-dot';
    const typeText = document.createElement('span');
    typeText.textContent = pickText(body.type, locale);
    badge.append(dot, typeText);

    const nameRow = document.createElement('div');
    nameRow.className = 'info-name-row';
    const inlineDot = document.createElement('span');
    inlineDot.className = 'info-name-dot';
    inlineDot.setAttribute('aria-hidden', 'true');

    const nameHeading = document.createElement('h2');
    nameHeading.className = 'info-name';
    nameHeading.textContent = pickText(body.name, locale);
    nameRow.append(inlineDot, nameHeading);

    titleWrap.append(badge, nameRow);

    const headerActions = document.createElement('div');
    headerActions.className = 'info-header-actions';

    const expandBtn = document.createElement('button');
    expandBtn.type = 'button';
    expandBtn.className = 'info-expand-btn';
    expandBtn.textContent =
      this.sheetState === 'expanded' ? t('detailsCollapse', locale) : t('detailsExpand', locale);
    expandBtn.addEventListener('click', () => {
      this.toggleExpanded();
    });

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'info-close-btn';
    closeBtn.title = t('close', locale);
    closeBtn.setAttribute('aria-label', t('close', locale));
    closeBtn.textContent = '×';
    closeBtn.addEventListener('click', () => {
      this.callbacks.onClose();
    });

    headerActions.append(expandBtn, closeBtn);
    header.append(titleWrap, headerActions);

    // Body
    const bodyWrap = document.createElement('div');
    bodyWrap.className = 'info-body';

    if (body.parentId) {
      const parent = getBodyById(body.parentId);
      if (parent) {
        const backBtn = document.createElement('button');
        backBtn.type = 'button';
        backBtn.className = 'info-parent-btn';
        backBtn.textContent = `← ${t('backToParent', locale)}: ${pickText(parent.name, locale)}`;
        backBtn.addEventListener('click', () => {
          this.callbacks.onNavigate(parent.id);
        });
        bodyWrap.appendChild(backBtn);
      }
    }

    const desc = document.createElement('p');
    desc.className = 'info-description';
    desc.textContent = pickText(body.description, locale);

    const statsGrid = document.createElement('div');
    statsGrid.className = 'info-stats-grid';

    const isCraft = Boolean(body.isArtificial);
    const statItems: Array<{ label: string; value: string }> = [
      { label: t(isCraft ? 'statSpacecraftSize' : 'statDiameter', locale), value: pickText(body.stats.diameter, locale) },
      { label: t(isCraft ? 'statSpacecraftAltitude' : 'statDistance', locale), value: pickText(body.stats.distance, locale) },
      { label: t(isCraft ? 'statSpacecraftPeriod' : 'statOrbitalPeriod', locale), value: pickText(body.stats.orbitalPeriod, locale) },
      { label: t(isCraft ? 'statSpacecraftSpeed' : 'statRotationPeriod', locale), value: pickText(body.stats.rotationPeriod, locale) },
      { label: t(isCraft ? 'statSpacecraftMass' : 'statTemperature', locale), value: pickText(body.stats.temperature, locale) },
      { label: t(isCraft ? 'statSpacecraftLaunch' : 'statMoons', locale), value: pickText(body.stats.moons, locale) },
    ];

    for (const stat of statItems) {
      const card = document.createElement('div');
      card.className = 'stat-card';
      const lbl = document.createElement('div');
      lbl.className = 'stat-label';
      lbl.textContent = stat.label;
      const val = document.createElement('div');
      val.className = 'stat-value';
      val.textContent = stat.value;
      card.append(lbl, val);
      statsGrid.appendChild(card);
    }

    bodyWrap.append(desc, statsGrid);

    const childBodies = getChildrenOfBody(body.id);
    const naturalMoons = childBodies.filter((c) => !c.isArtificial);
    const spacecraftChildren = childBodies.filter((c) => Boolean(c.isArtificial));

    const appendChildChipsBox = (titleKey: 'moonsInScene' | 'spacecraftInOrbit', items: CelestialBodyData[]) => {
      if (items.length === 0) return;
      const box = document.createElement('div');
      box.className = 'info-moons-box';

      const title = document.createElement('div');
      title.className = 'info-moons-title';
      title.textContent = t(titleKey, locale);

      const list = document.createElement('div');
      list.className = 'info-moons-list';

      for (const child of items) {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'info-moon-chip';
        chip.style.setProperty('--chip-accent', child.accentColor);

        const cDot = document.createElement('span');
        cDot.className = 'planet-chip-dot';
        const cLabel = document.createElement('span');
        cLabel.textContent = pickText(child.name, locale);
        chip.append(cDot, cLabel);
        chip.addEventListener('click', () => {
          this.callbacks.onNavigate(child.id);
        });
        list.appendChild(chip);
      }

      box.append(title, list);
      bodyWrap.appendChild(box);
    };

    appendChildChipsBox('moonsInScene', naturalMoons);
    appendChildChipsBox('spacecraftInOrbit', spacecraftChildren);

    const factBox = document.createElement('div');
    factBox.className = 'info-fact';
    const factTitle = document.createElement('div');
    factTitle.className = 'info-fact-title';
    factTitle.textContent = t('factTitle', locale);
    const factText = document.createElement('p');
    factText.className = 'info-fact-text';
    factText.textContent = pickText(body.fact, locale);
    factBox.append(factTitle, factText);

    const details = getBodyDetails(body.id);

    const actionRow = document.createElement('div');
    actionRow.className = 'info-action-row';

    const moreBtn = document.createElement('button');
    moreBtn.type = 'button';
    moreBtn.className = 'info-more-btn';
    moreBtn.setAttribute('aria-expanded', String(this.detailsOpen));
    const moreBtnLabel = document.createElement('span');
    moreBtnLabel.textContent = this.detailsOpen ? t('hideDetails', locale) : t('moreDetails', locale);
    const moreBtnArrow = document.createElement('span');
    moreBtnArrow.className = 'info-more-arrow';
    moreBtnArrow.setAttribute('aria-hidden', 'true');
    moreBtnArrow.textContent = this.detailsOpen ? '▴' : '▾';
    moreBtn.append(moreBtnLabel, moreBtnArrow);

    const speakBtn = document.createElement('button');
    speakBtn.type = 'button';
    speakBtn.className = `info-speak-btn${this.speaking ? ' is-speaking' : ''}`;
    speakBtn.setAttribute('aria-pressed', String(this.speaking));
    speakBtn.textContent = `🔊 ${this.speaking ? t('voiceStop', locale) : t('voiceSpeak', locale)}`;
    speakBtn.addEventListener('click', () => {
      const next = this.callbacks.onToggleSpeak?.(body) ?? false;
      this.setSpeakingUI(next);
    });

    actionRow.append(moreBtn, speakBtn);

    const calcMetrics = computeVisitorStats(body, this.profile);
    let calcBox: HTMLElement | null = null;
    if (calcMetrics) {
      calcBox = document.createElement('div');
      calcBox.className = 'info-calc-box';

      const calcTitle = document.createElement('div');
      calcTitle.className = 'info-detail-title';
      calcTitle.textContent = t('meOnPlanetTitle', locale);

      const inputsRow = document.createElement('div');
      inputsRow.className = 'info-calc-inputs';

      const makeField = (labelText: string, val: number, min: number, max: number, onChange: (n: number) => void) => {
        const label = document.createElement('label');
        label.className = 'info-calc-field';
        const span = document.createElement('span');
        span.textContent = labelText;
        const input = document.createElement('input');
        input.type = 'number';
        input.min = String(min);
        input.max = String(max);
        input.value = String(val);
        input.className = 'info-calc-input';
        input.addEventListener('input', () => {
          const num = Number(input.value);
          if (Number.isFinite(num) && num > 0) {
            onChange(num);
          }
        });
        label.append(span, input);
        return label;
      };

      const resultsRow = document.createElement('div');
      resultsRow.className = 'info-calc-results';

      const makeMetric = (labelText: string, valueText: string) => {
        const box = document.createElement('div');
        box.className = 'info-calc-metric';
        const lbl = document.createElement('div');
        lbl.className = 'info-calc-metric-label';
        lbl.textContent = labelText;
        const val = document.createElement('div');
        val.className = 'info-calc-metric-val';
        val.textContent = valueText;
        box.append(lbl, val);
        return { box, val };
      };

      const ageCard = makeMetric(t('meYourAge', locale), calcMetrics.ageStr);
      const weightCard = makeMetric(t('meYourWeight', locale), calcMetrics.weightStr);
      const jumpCard = makeMetric(t('meYourJump', locale), calcMetrics.jumpStr);

      const refreshCalc = (): void => {
        try {
          window.localStorage.setItem(VISITOR_PROFILE_KEY, JSON.stringify(this.profile));
        } catch {
          // Ignore storage errors
        }
        const updated = computeVisitorStats(body, this.profile);
        if (!updated) return;
        ageCard.val.textContent = updated.ageStr;
        weightCard.val.textContent = updated.weightStr;
        jumpCard.val.textContent = updated.jumpStr;
        this.callbacks.onProfileChange?.(this.profile.ageYears, this.profile.weightKg);
      };

      inputsRow.append(
        makeField(t('meAgeLabel', locale), this.profile.ageYears, 1, 120, (n) => {
          this.profile.ageYears = n;
          refreshCalc();
        }),
        makeField(t('meWeightLabel', locale), this.profile.weightKg, 1, 300, (n) => {
          this.profile.weightKg = n;
          refreshCalc();
        }),
      );

      resultsRow.append(ageCard.box, weightCard.box, jumpCard.box);
      calcBox.append(calcTitle, inputsRow, resultsRow);
    }

    const detailsSection = document.createElement('div');
    detailsSection.className = `info-details-section${this.detailsOpen ? '' : ' is-hidden'}`;

    const detailBlocks: Array<{ title: string; text: string }> = [
      { title: t('detailOverviewTitle', locale), text: pickText(details.overview, locale) },
      {
        title: t(isCraft ? 'detailCraftDesignTitle' : 'detailAtmosphereTitle', locale),
        text: pickText(details.atmosphere, locale),
      },
      {
        title: t(isCraft ? 'detailCraftInstrumentsTitle' : 'detailStructureTitle', locale),
        text: pickText(details.structure, locale),
      },
      {
        title: t(isCraft ? 'detailCraftHistoryTitle' : 'detailExplorationTitle', locale),
        text: pickText(details.exploration, locale),
      },
    ];

    for (const block of detailBlocks) {
      const card = document.createElement('div');
      card.className = 'info-detail-block';
      const title = document.createElement('div');
      title.className = 'info-detail-title';
      title.textContent = block.title;
      const text = document.createElement('p');
      text.className = 'info-detail-text';
      text.textContent = block.text;
      card.append(title, text);
      detailsSection.appendChild(card);
    }

    const factsCard = document.createElement('div');
    factsCard.className = 'info-detail-block';
    const factsTitle = document.createElement('div');
    factsTitle.className = 'info-detail-title';
    factsTitle.textContent = t('detailFactsTitle', locale);
    const factsList = document.createElement('ul');
    factsList.className = 'info-facts-list';
    for (const factItem of details.facts) {
      const li = document.createElement('li');
      li.textContent = pickText(factItem, locale);
      factsList.appendChild(li);
    }
    factsCard.append(factsTitle, factsList);
    detailsSection.appendChild(factsCard);

    moreBtn.addEventListener('click', () => {
      this.detailsOpen = !this.detailsOpen;
      this.panelEl.classList.toggle('is-details-open', this.detailsOpen);
      detailsSection.classList.toggle('is-hidden', !this.detailsOpen);
      moreBtn.setAttribute('aria-expanded', String(this.detailsOpen));
      moreBtnLabel.textContent = this.detailsOpen ? t('hideDetails', locale) : t('moreDetails', locale);
      moreBtnArrow.textContent = this.detailsOpen ? '▴' : '▾';
      if (this.detailsOpen) {
        detailsSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });

    const credits = document.createElement('div');
    credits.className = 'info-credits';
    credits.textContent = t('credits', locale);

    if (calcBox) {
      bodyWrap.append(factBox, calcBox, actionRow, detailsSection, credits);
    } else {
      bodyWrap.append(factBox, actionRow, detailsSection, credits);
    }

    // Footer Prev / Next tour navigation
    const footer = document.createElement('div');
    footer.className = 'info-footer';

    const currentIdx = SOLAR_SYSTEM_BODIES.findIndex((b) => b.id === body.id);
    const prevBody =
      SOLAR_SYSTEM_BODIES[(currentIdx - 1 + SOLAR_SYSTEM_BODIES.length) % SOLAR_SYSTEM_BODIES.length];
    const nextBody = SOLAR_SYSTEM_BODIES[(currentIdx + 1) % SOLAR_SYSTEM_BODIES.length];

    const prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'info-nav-btn';
    prevBtn.textContent = `← ${pickText(prevBody.name, locale)}`;
    prevBtn.addEventListener('click', () => {
      this.callbacks.onNavigate(prevBody.id);
    });

    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'info-nav-btn';
    nextBtn.textContent = `${pickText(nextBody.name, locale)} →`;
    nextBtn.addEventListener('click', () => {
      this.callbacks.onNavigate(nextBody.id);
    });

    footer.append(prevBtn, nextBtn);

    this.panelEl.append(handle, header, bodyWrap, footer);
  }

  private toggleExpanded(): void {
    this.setSheetState(this.sheetState === 'expanded' ? 'compact' : 'expanded');
  }
}
