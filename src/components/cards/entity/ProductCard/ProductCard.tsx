'use client';

import { useState, useRef } from 'react';
import type { Produto } from '@/src/types/produto';
import StockGrid from '@/src/components/features/StockGrid';
import { ICONS } from '@/src/constants/icons';
import { STRINGS } from '@/src/constants/strings';
import { formatCurrency } from '@/src/utils/formatters/currency';
import { isProdutoEsgotado } from '@/src/utils/mappers/produtoMappers';
import { locationService } from '@/src/services/locationService';
import { MapPin, Pencil, Check, X } from 'lucide-react';
import styles from './ProductCard.module.css';

interface ProductCardProps {
  produto: Produto;
  onClose: (codigo: string) => void;
}

export default function ProductCard({ produto, onClose }: ProductCardProps) {
  const CloseIcon = ICONS.close;
  const esgotado = isProdutoEsgotado(produto);

  const [corredor, setCorredor]   = useState(produto.corredor   ?? '');
  const [prateleira, setPrateleira] = useState(produto.prateleira ?? '');
  const [editing, setEditing] = useState(false);
  const [saving, setSaving]   = useState(false);

  const corredorRef = useRef<HTMLInputElement>(null);

  function startEdit() {
    setEditing(true);
    setTimeout(() => corredorRef.current?.focus(), 0);
  }

  function cancelEdit() {
    setCorredor(produto.corredor   ?? '');
    setPrateleira(produto.prateleira ?? '');
    setEditing(false);
  }

  async function saveEdit() {
    setSaving(true);
    try {
      await locationService.update(produto.codigo, corredor, prateleira);
      setEditing(false);
    } finally {
      setSaving(false);
    }
  }

  const hasLocation = corredor.trim() || prateleira.trim();

  return (
    <article
      className={`${styles.card} ${esgotado ? styles.esgotado : ''}`}
      data-codigo={produto.codigo}
    >
      <button
        type="button"
        className={styles.closeBtn}
        onClick={() => onClose(produto.codigo)}
        aria-label={STRINGS.actions.close}
      >
        <CloseIcon size={18} strokeWidth={2} />
      </button>

      {esgotado && <div className={styles.esgotadoBadge}>{STRINGS.product.esgotado}</div>}

      <div className={styles.header}>
        <span className={styles.codigo}>{produto.codigo}</span>
        <span className={styles.categoria}>
          {produto.categoria || produto.grupo || ''}
        </span>
      </div>

      <h2 className={styles.modelo}>{produto.modelo || 'Sem descrição'}</h2>

      <div className={styles.divider} />

      <StockGrid produto={produto} />

      {/* Localização */}
      <div className={styles.locationRow}>
        <MapPin size={13} className={styles.locationIcon} />

        {editing ? (
          <div className={styles.locationEditWrap}>
            <input
              ref={corredorRef}
              className={styles.locationInput}
              placeholder="Corredor"
              value={corredor}
              onChange={e => setCorredor(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') saveEdit(); if (e.key === 'Escape') cancelEdit(); }}
              disabled={saving}
            />
            <span className={styles.locationSep}>·</span>
            <input
              className={styles.locationInput}
              placeholder="Prateleira"
              value={prateleira}
              onChange={e => setPrateleira(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') saveEdit(); if (e.key === 'Escape') cancelEdit(); }}
              disabled={saving}
            />
            <button type="button" className={styles.locationActionBtn} onClick={saveEdit} disabled={saving} title="Salvar">
              <Check size={13} />
            </button>
            <button type="button" className={`${styles.locationActionBtn} ${styles.locationCancelBtn}`} onClick={cancelEdit} disabled={saving} title="Cancelar">
              <X size={13} />
            </button>
          </div>
        ) : (
          <div className={styles.locationDisplay}>
            {hasLocation ? (
              <span className={styles.locationText}>
                {[corredor, prateleira].filter(Boolean).join(' · ')}
              </span>
            ) : (
              <span className={styles.locationEmpty}>Definir localização</span>
            )}
            <button type="button" className={styles.locationEditBtn} onClick={startEdit} title="Editar localização">
              <Pencil size={12} />
            </button>
          </div>
        )}
      </div>

      <div className={styles.priceBlock}>
        <span className={styles.priceLabel}>{STRINGS.product.priceLabel}</span>
        <span className={styles.priceValue}>{formatCurrency(produto.preco)}</span>
      </div>
    </article>
  );
}
