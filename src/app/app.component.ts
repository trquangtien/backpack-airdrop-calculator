import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DecimalPipe } from '@angular/common';

interface FdvPreset {
  label: string;
  value: number;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [FormsModule, DecimalPipe],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
})
export class AppComponent {
  // ── Airdrop constants ────────────────────────────────────────────────────
  readonly TOTAL_POINTS = 440_000_000;
  readonly TOTAL_SUPPLY = 1_000_000_000;
  readonly POINTS_ALLOC_PCT = 0.24; // 24 %
  readonly MAD_LADS_ALLOC_PCT = 0.01; // 1 %
  readonly TOTAL_MAD_LADS = 10_000;

  readonly POINTS_TOKEN_POOL = this.TOTAL_SUPPLY * this.POINTS_ALLOC_PCT; // 240 M
  readonly MAD_LADS_TOKEN_POOL = this.TOTAL_SUPPLY * this.MAD_LADS_ALLOC_PCT; // 10 M
  readonly TOKENS_PER_MAD_LAD = this.MAD_LADS_TOKEN_POOL / this.TOTAL_MAD_LADS; // 1 000
  /** How many BPACK tokens 1 point earns — fixed by the pool ratios */
  readonly TOKENS_PER_POINT = this.POINTS_TOKEN_POOL / this.TOTAL_POINTS; // ≈ 0.545454…

  readonly fdvPresets: FdvPreset[] = [
    { label: '$500M', value: 500_000_000 },
    { label: '$1B', value: 1_000_000_000 },
    { label: '$2B', value: 2_000_000_000 },
    { label: '$5B', value: 5_000_000_000 },
    { label: '$10B', value: 10_000_000_000 },
  ];

  // ── Reactive signals ──────────────────────────────────────────────────────
  private _userPoints = signal<number>(0);
  private _estimatedFDV = signal<number>(1_000_000_000);
  private _madLadsHeld = signal<number>(0);

  // Getter / setter pairs so [(ngModel)] works cleanly with signals
  get userPointsModel(): number {
    return this._userPoints();
  }
  set userPointsModel(v: number) {
    this._userPoints.set(Math.max(0, +v || 0));
  }

  get estimatedFDVModel(): number {
    return this._estimatedFDV();
  }
  set estimatedFDVModel(v: number) {
    this._estimatedFDV.set(Math.max(0, +v || 0));
  }

  get madLadsHeldModel(): number {
    return this._madLadsHeld();
  }
  set madLadsHeldModel(v: number) {
    this._madLadsHeld.set(Math.min(Math.max(0, +v || 0), this.TOTAL_MAD_LADS));
  }

  // Public read-only signal accessors for template
  readonly userPoints = this._userPoints.asReadonly();
  readonly estimatedFDV = this._estimatedFDV.asReadonly();
  readonly madLadsHeld = this._madLadsHeld.asReadonly();

  // ── Computed values ───────────────────────────────────────────────────────
  readonly tokenPrice = computed(
    () => this._estimatedFDV() / this.TOTAL_SUPPLY
  );

  readonly pointsShare = computed(
    () => this._userPoints() / this.TOTAL_POINTS
  );

  readonly tokensFromPoints = computed(
    () => this.pointsShare() * this.POINTS_TOKEN_POOL
  );

  readonly tokensFromNFTs = computed(
    () => this._madLadsHeld() * this.TOKENS_PER_MAD_LAD
  );

  readonly totalTokens = computed(
    () => this.tokensFromPoints() + this.tokensFromNFTs()
  );

  readonly valueFromPoints = computed(
    () => this.tokensFromPoints() * this.tokenPrice()
  );

  readonly valueFromNFTs = computed(
    () => this.tokensFromNFTs() * this.tokenPrice()
  );

  readonly totalValue = computed(
    () => this.totalTokens() * this.tokenPrice()
  );

  readonly totalSupplyShare = computed(
    () => this.totalTokens() / this.TOTAL_SUPPLY
  );

  /** USD value earned per 1 point — changes with FDV */
  readonly usdPerPoint = computed(
    () => this.TOKENS_PER_POINT * this.tokenPrice()
  );

  readonly pointsBarPct = computed(() => {
    const total = this.totalTokens();
    return total > 0 ? (this.tokensFromPoints() / total) * 100 : 0;
  });

  readonly nftBarPct = computed(() => {
    const total = this.totalTokens();
    return total > 0 ? (this.tokensFromNFTs() / total) * 100 : 0;
  });

  // ── Actions ───────────────────────────────────────────────────────────────
  setFDV(value: number): void {
    this._estimatedFDV.set(value);
  }

  // ── Formatting helpers ────────────────────────────────────────────────────
  formatTokens(n: number): string {
    return n.toLocaleString('en-US', { maximumFractionDigits: 2 });
  }

  formatUSD(n: number): string {
    if (n === 0) return '$0.00';
    if (n >= 1_000_000_000)
      return `$${(n / 1_000_000_000).toFixed(3)}B`;
    if (n >= 1_000_000)
      return `$${(n / 1_000_000).toFixed(3)}M`;
    if (n >= 1_000)
      return `$${(n / 1_000).toFixed(3)}K`;
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 4,
    }).format(n);
  }

  formatFDVLabel(fdv: number): string {
    if (fdv >= 1_000_000_000)
      return `$${(fdv / 1_000_000_000).toFixed(2)}B`;
    if (fdv >= 1_000_000)
      return `$${(fdv / 1_000_000).toFixed(2)}M`;
    return `$${fdv.toLocaleString()}`;
  }

  formatPct(n: number, decimals = 6): string {
    return `${(n * 100).toFixed(decimals)}%`;
  }
}
