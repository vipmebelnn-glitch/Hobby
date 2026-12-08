import {
  getBodyById,
  SOLAR_SYSTEM_BODIES,
  type CelestialBodyData,
  type CelestialBodyId,
} from '../data/solarSystemData';
import { getLocale, pickText } from '../i18n/translations';
import type { ProjectedBodyScreenPos } from '../scene/SolarScene';

export class LabelsOverlay {
  private readonly container: HTMLElement;
  private readonly elements = new Map<
    CelestialBodyId,
    {
      btn: HTMLButtonElement;
      textSpan: HTMLSpanElement;
      data: CelestialBodyData;
      lastOpacity: string;
      lastInteractive: boolean;
    }
  >();
  private visible = true;
  private selectedId: CelestialBodyId | null = null;

  constructor(container: HTMLElement, onSelect: (id: CelestialBodyId) => void) {
    this.container = container;

    for (const body of SOLAR_SYSTEM_BODIES) {
      if (body.hideLabel) continue;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'planet-label';
      if (body.parentId) {
        btn.classList.add('is-moon-label');
      }
      btn.style.setProperty('--label-accent', body.accentColor);
      btn.dataset.bodyId = body.id;

      const dot = document.createElement('span');
      dot.className = 'planet-label-dot';
      dot.setAttribute('aria-hidden', 'true');

      const textSpan = document.createElement('span');
      textSpan.textContent = pickText(body.name, getLocale());

      btn.append(dot, textSpan);
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        onSelect(body.id);
      });

      this.container.appendChild(btn);
      this.elements.set(body.id, {
        btn,
        textSpan,
        data: body,
        lastOpacity: '',
        lastInteractive: true,
      });
    }
  }

  setVisible(visible: boolean): void {
    this.visible = visible;
    this.container.style.display = visible ? 'block' : 'none';
  }

  isVisible(): boolean {
    return this.visible;
  }

  setSelected(id: CelestialBodyId | null): void {
    this.selectedId = id;
    for (const [bodyId, entry] of this.elements.entries()) {
      entry.btn.classList.toggle('is-selected', bodyId === id);
    }
  }

  updateLocale(): void {
    const locale = getLocale();
    for (const entry of this.elements.values()) {
      entry.textSpan.textContent = pickText(entry.data.name, locale);
    }
  }

  updatePositions(projected: ProjectedBodyScreenPos[]): void {
    if (!this.visible) return;

    const selectedBody = this.selectedId ? getBodyById(this.selectedId) : undefined;
    const selectedParentId = selectedBody?.parentId;

    for (const item of projected) {
      const entry = this.elements.get(item.id);
      if (!entry) continue;

      const parentId = item.data.parentId;
      const isMoonContextActive =
        parentId != null &&
        (this.selectedId === item.id ||
          this.selectedId === parentId ||
          selectedParentId === parentId);

      // Hide satellite labels in wide overview so Jupiter/Saturn/Earth aren't crowded
      const hideSatelliteFar =
        parentId != null && !isMoonContextActive && item.distanceToCamera > 46;

      if (!item.visible || hideSatelliteFar) {
        if (entry.lastOpacity !== '0') {
          entry.btn.style.opacity = '0';
          entry.lastOpacity = '0';
        }
        if (entry.lastInteractive) {
          entry.btn.style.pointerEvents = 'none';
          entry.lastInteractive = false;
        }
        continue;
      }

      const x = item.x.toFixed(2);
      const y = (item.y - 8).toFixed(2);
      entry.btn.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -100%)`;

      const nextOpacity = item.id === this.selectedId ? '1' : parentId ? '0.84' : '0.92';
      if (entry.lastOpacity !== nextOpacity) {
        entry.btn.style.opacity = nextOpacity;
        entry.lastOpacity = nextOpacity;
      }
      if (!entry.lastInteractive) {
        entry.btn.style.pointerEvents = 'auto';
        entry.lastInteractive = true;
      }
    }
  }
}
