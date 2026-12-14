/**
 * Chatbot local à intentions (patron SAGA Chatbot.tsx) : sans modèle de langage, sans appel sortant.
 * Bouton rond de 52 px fixé en bas à droite ; fenêtre de 380 sur 500 px, plein écran sur smartphone.
 * Audit de la version 0.6.4 (E70) : intentions FR et NL des écrans livrés jusqu'à la 0.6.3 ; question ramenée sans accent ni majuscule ;
 * clé reconnue au début d'un mot seulement ; lien vers un écran proposé seulement si le rôle de la personne l'ouvre (confort d'affichage :
 * le serveur recontrôle chaque appel). Aucune question n'est envoyée ni gardée : elle reste dans la fenêtre jusqu'à sa fermeture.
 */
import { useState } from 'react';
import { Button, Card, Grid, Input, Space, Typography } from 'antd';
import { MessageOutlined, CloseOutlined, SendOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useI18n } from '../contexts/I18nContext';
import { agentRoles, auditRoles, registerRoles, useAuth } from '../contexts/AuthContext';
import { intents, type ChatAccess } from '../i18n';

interface Msg { from: 'bot' | 'user'; text: string; route?: string; restricted?: boolean }
export interface ChatAnswer { key: string; route?: string; restricted?: boolean }

/** Forme commune de la question et des clés : minuscules, sans accent, ponctuation et apostrophes changées en espaces. */
export function normalize(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/g, ' ').trim();
}

/** Positions où la clé commence un mot de la question normalisée ; avec whole, elle doit aussi finir le mot. */
function starts(text: string, key: string, whole: boolean): number[] {
  const out: number[] = [];
  for (let i = text.indexOf(key); i !== -1; i = text.indexOf(key, i + 1)) {
    const end = i + key.length;
    if ((i === 0 || text[i - 1] === ' ') && (!whole || end === text.length || text[end] === ' ')) out.push(i);
  }
  return out;
}

/** Intention retenue pour une question ; can dit si le rôle de la personne ouvre un écran (tout est ouvert par défaut, pour les tests). */
export function answer(q: string, can: (a: ChatAccess) => boolean = () => true): ChatAnswer {
  const text = normalize(q);
  if (!text) return { key: 'chat.unknown' };
  const hits: { intent: number; key: string; at: number; len: number }[] = [];
  intents.forEach((it, intent) => {
    for (const raw of it.keys) {
      const key = normalize(raw);
      if (key) for (const at of starts(text, key, raw.endsWith('='))) hits.push({ intent, key, at, len: key.length });
    }
  });
  // Deux clés qui se recouvrent à la même place : la plus longue l'emporte (« registre » sur « registr », « expediteur » sur « expedi »).
  const kept = hits.filter((h) => !hits.some((o) => o !== h && o.len > h.len && o.at <= h.at && o.at + o.len >= h.at + h.len));
  const score = new Map<number, Set<string>>();
  for (const h of kept) score.set(h.intent, (score.get(h.intent) || new Set()).add(h.key));
  let best = -1; let bestScore = 0;
  for (const [intent, keys] of score) if (keys.size > bestScore || (keys.size === bestScore && intent < best)) { best = intent; bestScore = keys.size; }
  if (best < 0) return { key: 'chat.unknown' };
  const it = intents[best];
  if (!it.routes || it.routes.length === 0) return { key: it.answer };
  const allowed = it.routes.find((r) => !r.access || can(r.access));
  return allowed ? { key: it.answer, route: allowed.to } : { key: it.answer, restricted: true };
}

export default function Chatbot() {
  const { t } = useI18n();
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const screens = Grid.useBreakpoint();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const send = () => {
    if (!q.trim()) return;
    const register = registerRoles(user).length > 0;
    const can = (a: ChatAccess) => (a === 'register' ? register : a === 'treat' ? register || agentRoles(user).length > 0
      : a === 'audit' ? auditRoles(user).length > 0 : isAdmin);
    const a = answer(q, can);
    setMsgs((m) => [...m, { from: 'user', text: q }, { from: 'bot', text: a.key, route: a.route, restricted: a.restricted }]);
    setQ('');
  };
  const mobile = screens.md === false;
  return (
    <div className="chatbot-widget">
      {!open && (
        <Button type="primary" shape="circle" aria-label={t('chat.open')} icon={<MessageOutlined />} onClick={() => setOpen(true)}
          style={{ position: 'fixed', right: 20, bottom: 20, width: 52, height: 52, zIndex: 20, boxShadow: '0 4px 12px rgba(0,0,0,0.2)' }} />
      )}
      {open && (
        <Card title={t('chat.title')} role="dialog" aria-label={t('chat.title')}
          extra={<Button type="text" aria-label={t('common.close')} icon={<CloseOutlined />} onClick={() => setOpen(false)} />}
          style={mobile ? { position: 'fixed', inset: 0, zIndex: 30, borderRadius: 0 } : { position: 'fixed', right: 20, bottom: 20, width: 380, height: 500, zIndex: 30, borderRadius: 16, display: 'flex', flexDirection: 'column' }}
          styles={{ body: { flex: 1, display: 'flex', flexDirection: 'column', gap: 8, overflow: 'hidden' } }}>
          <div style={{ flex: 1, overflow: 'auto' }} aria-live="polite">
            <Typography.Paragraph type="secondary">{t('chat.hello')}</Typography.Paragraph>
            {msgs.map((m, i) => (
              <div key={i} style={{ textAlign: m.from === 'user' ? 'right' : 'left', marginBottom: 8 }}>
                <Typography.Text>{m.from === 'bot' ? t(m.text) : m.text}</Typography.Text>
                {m.restricted && <div><Typography.Text type="secondary">{t('chat.restricted')}</Typography.Text></div>}
                {m.route && <div><Button size="small" type="link" onClick={() => { navigate(m.route!); setOpen(false); }}>{t('chat.go')}</Button></div>}
              </div>
            ))}
          </div>
          <Space.Compact style={{ width: '100%' }}>
            <Input autoComplete="off" name="chat" aria-label={t('chat.placeholder')} placeholder={t('chat.placeholder')} value={q} onChange={(e) => setQ(e.target.value)} onPressEnter={send} />
            <Button type="primary" aria-label={t('chat.send')} icon={<SendOutlined />} onClick={send} />
          </Space.Compact>
        </Card>
      )}
    </div>
  );
}
