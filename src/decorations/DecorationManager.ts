import { FairyLights } from "./FairyLights";
import { Ornament } from "./Ornament";
import type { OrnamentType, LightColorTheme } from "../types";

export class DecorationManager {
  private lights: FairyLights[] = [];
  private ornaments: Ornament[] = [];
  private draggedLight: {
    light: FairyLights;
    handle: "p1" | "p2" | "pMid" | "body";
    startMouseX: number;
    startMouseY: number;
    p1StartX: number;
    p1StartY: number;
    p2StartX: number;
    p2StartY: number;
    pMidStartX: number;
    pMidStartY: number;
  } | null = null;
  private draggedOrnament: { ornament: Ornament; offsetX: number; offsetY: number } | null = null;

  private static readonly SAVE_KEY = "winterdesk-decorations";

  constructor() {
    const screenW = window.innerWidth;
    if (!this.loadSaved(screenW)) {
      this.lights.push(new FairyLights(0, 4, screenW, 4, "rainbow"));
      this.ornaments.push(new Ornament(screenW * 0.18, 28, "red-bauble"));
      this.ornaments.push(new Ornament(screenW * 0.36, 28, "wreath"));
      this.ornaments.push(new Ornament(screenW * 0.54, 28, "bells"));
      this.ornaments.push(new Ornament(screenW * 0.72, 28, "tree"));
      this.ornaments.push(new Ornament(screenW * 0.88, 28, "gold-bauble"));
    }
  }

  private loadSaved(screenW: number): boolean {
    try {
      const raw = localStorage.getItem(DecorationManager.SAVE_KEY);
      if (!raw) return false;
      const data = JSON.parse(raw) as {
        lights: { p1x: number; p1y: number; p2x: number; p2y: number; pMidX: number; pMidY: number; theme: LightColorTheme }[];
        ornaments: { x: number; y: number; type: OrnamentType }[];
      };
      for (const l of data.lights) {
        const fl = new FairyLights(l.p1x, l.p1y, l.p2x, l.p2y, l.theme);
        fl.pMid.x = l.pMidX;
        fl.pMid.y = l.pMidY;
        this.lights.push(fl);
      }
      for (const o of data.ornaments) {
        this.ornaments.push(new Ornament(o.x, o.y, o.type));
      }
      if (data.lights.length === 0 && data.ornaments.length === 0) {
        this.lights.push(new FairyLights(0, 4, screenW, 4, "rainbow"));
      }
      return true;
    } catch {
      return false;
    }
  }

  public saveState(): void {
    const data = {
      lights: this.lights.map(l => ({
        p1x: l.p1.x, p1y: l.p1.y,
        p2x: l.p2.x, p2y: l.p2.y,
        pMidX: l.pMid.x, pMidY: l.pMid.y,
        theme: l.theme
      })),
      ornaments: this.ornaments.map(o => ({ x: o.x, y: o.y, type: o.type }))
    };
    localStorage.setItem(DecorationManager.SAVE_KEY, JSON.stringify(data));
  }

  public resize(newWidth: number): void {
    if (this.lights.length > 0) {
      this.lights[0].resize(newWidth);
    }
  }

  public setLightsTheme(theme: LightColorTheme): void {
    for (const light of this.lights) {
      light.setColorTheme(theme);
    }
  }

  public setLightsHeight(newY: number): void {
    for (const light of this.lights) {
      light.setHeight(newY);
    }
  }

  public setLightsSag(depth: number): void {
    for (const light of this.lights) {
      light.setSag(depth);
    }
  }

  public addLights(x1: number, y1: number, x2: number, y2: number, theme: LightColorTheme = "rainbow"): void {
    this.lights.push(new FairyLights(x1, y1, x2, y2, theme));
  }

  public addOrnament(x: number, y: number, type: OrnamentType): void {
    this.ornaments.push(new Ornament(x, y, type));
    this.saveState();
  }

  public clearOrnaments(): void {
    this.ornaments = [];
    this.saveState();
  }

  public removeOrnamentAt(px: number, py: number): boolean {
    for (let i = this.ornaments.length - 1; i >= 0; i--) {
      if (this.ornaments[i].containsPoint(px, py)) {
        this.ornaments.splice(i, 1);
        this.saveState();
        return true;
      }
    }
    return false;
  }

  public update(): void {
    for (const light of this.lights) {
      light.update();
    }
    for (const ornament of this.ornaments) {
      ornament.update();
    }
  }

  public draw(ctx: CanvasRenderingContext2D): void {
    for (const light of this.lights) {
      light.draw(ctx);
    }
    for (const ornament of this.ornaments) {
      ornament.draw(ctx);
    }
  }

  public hitTest(px: number, py: number): boolean {
    for (const light of this.lights) {
      if (light.hitTest(px, py) !== null) return true;
    }
    for (const ornament of this.ornaments) {
      if (ornament.containsPoint(px, py)) return true;
    }
    return false;
  }

  public isDraggingAny(): boolean {
    return this.draggedLight !== null || this.draggedOrnament !== null;
  }

  public handleMouseDown(px: number, py: number, button = 0): boolean {
    if (button === 2) {
      return this.removeOrnamentAt(px, py);
    }

    for (const light of this.lights) {
      const hit = light.hitTest(px, py);
      if (hit) {
        this.draggedLight = {
          light,
          handle: hit,
          startMouseX: px,
          startMouseY: py,
          p1StartX: light.p1.x,
          p1StartY: light.p1.y,
          p2StartX: light.p2.x,
          p2StartY: light.p2.y,
          pMidStartX: light.pMid.x,
          pMidStartY: light.pMid.y
        };
        if (hit === "p1") light.isDraggingP1 = true;
        if (hit === "p2") light.isDraggingP2 = true;
        if (hit === "pMid") light.isDraggingPMid = true;
        if (hit === "body") light.isDraggingBody = true;
        return true;
      }
    }

    for (const ornament of this.ornaments) {
      if (ornament.containsPoint(px, py)) {
        this.draggedOrnament = {
          ornament,
          offsetX: px - ornament.x,
          offsetY: py - ornament.y
        };
        ornament.isDragging = true;
        return true;
      }
    }

    return false;
  }

  public handleMouseMove(px: number, py: number): boolean {
    if (this.draggedLight) {
      const dx = px - this.draggedLight.startMouseX;
      const dy = py - this.draggedLight.startMouseY;

      if (this.draggedLight.handle === "p1") {
        this.draggedLight.light.p1.x = px;
        this.draggedLight.light.p1.y = py;
      } else if (this.draggedLight.handle === "p2") {
        this.draggedLight.light.p2.x = px;
        this.draggedLight.light.p2.y = py;
      } else if (this.draggedLight.handle === "pMid") {
        this.draggedLight.light.pMid.x = px;
        this.draggedLight.light.pMid.y = py;
      } else if (this.draggedLight.handle === "body") {
        this.draggedLight.light.p1.x = this.draggedLight.p1StartX + dx;
        this.draggedLight.light.p1.y = this.draggedLight.p1StartY + dy;
        this.draggedLight.light.p2.x = this.draggedLight.p2StartX + dx;
        this.draggedLight.light.p2.y = this.draggedLight.p2StartY + dy;
        this.draggedLight.light.pMid.x = this.draggedLight.pMidStartX + dx;
        this.draggedLight.light.pMid.y = this.draggedLight.pMidStartY + dy;
      }
      return true;
    }

    if (this.draggedOrnament) {
      this.draggedOrnament.ornament.x = px - this.draggedOrnament.offsetX;
      this.draggedOrnament.ornament.y = py - this.draggedOrnament.offsetY;
      return true;
    }

    let hovering = false;
    for (const light of this.lights) {
      const hit = light.hitTest(px, py);
      light.isHovered = hit !== null;
      if (hit) hovering = true;
    }

    if (!hovering) {
      for (const ornament of this.ornaments) {
        if (ornament.containsPoint(px, py)) {
          hovering = true;
          ornament.impulse(0.08);
          break;
        }
      }
    }

    return hovering;
  }

  public handleMouseUp(): void {
    let changed = false;
    if (this.draggedLight) {
      this.draggedLight.light.isDraggingP1 = false;
      this.draggedLight.light.isDraggingP2 = false;
      this.draggedLight.light.isDraggingPMid = false;
      this.draggedLight.light.isDraggingBody = false;
      this.draggedLight = null;
      changed = true;
    }

    if (this.draggedOrnament) {
      this.draggedOrnament.ornament.isDragging = false;
      this.draggedOrnament = null;
      changed = true;
    }

    if (changed) this.saveState();
  }
}
