import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { alarmeExatoLiberado, notificacoesPermitidas } from '../../backend/servicos/notificacoes';

export interface EstadoDasNotificacoes {
  permitidas: boolean;
  alarmeExato: boolean;
}

// O que o aparelho realmente permite, que pode ser diferente do interruptor do app: a pessoa bloqueia
// nas configurações do sistema. Relê toda vez que o app volta ao primeiro plano (ela acabou de liberar).
// `null` até a primeira leitura: não mostra aviso falso.
export function useEstadoDasNotificacoes(): { estado: EstadoDasNotificacoes | null; reler: () => Promise<void> } {
  const [estado, setEstado] = useState<EstadoDasNotificacoes | null>(null);
  const reler = useCallback(async () => {
    try {
      setEstado({ permitidas: await notificacoesPermitidas(), alarmeExato: await alarmeExatoLiberado() });
    } catch (erro) {
      console.error(erro);
    }
  }, []);
  useEffect(() => {
    void reler();
    const inscricao = AppState.addEventListener('change', (s) => s === 'active' && void reler());
    return () => inscricao.remove();
  }, [reler]);
  return { estado, reler };
}
