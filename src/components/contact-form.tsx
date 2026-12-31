"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";
import styles from "@/styles/contact.module.css";

/* ---------- LOGIN DE DEMONSTRAÇÃO ----------
 * Não verifica quem é a pessoa e não protege nada: só guarda nome e e-mail nesta aba.
 * Troque estas funções pelo sistema de login real (ex.: Auth.js). */
const KEY = "journey:demo-user";
const listeners = new Set<() => void>();
let memory: string | null = null; // usado se o navegador bloquear o sessionStorage

function readUser() {
  try {
    return sessionStorage.getItem(KEY);
  } catch {
    return memory;
  }
}

function writeUser(value: string | null) {
  memory = value;
  try {
    if (value) sessionStorage.setItem(KEY, value);
    else sessionStorage.removeItem(KEY);
  } catch {
    // fica só na memória
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const TEXT = {
  pt: {
    title: "Contato", loginLead: "Entre para falar com o suporte.", name: "Nome", email: "E-mail", login: "Entrar",
    demo: "Login de demonstração: não há verificação de conta.", hello: "Falando como", logout: "Sair",
    subject: "Assunto", message: "Sua mensagem", send: "Enviar",
    pending: "O envio ainda não está disponível. Sua mensagem não foi enviada.",
  },
  en: {
    title: "Contact", loginLead: "Sign in to talk to support.", name: "Name", email: "Email", login: "Sign in",
    demo: "Demo sign-in: accounts are not verified.", hello: "Writing as", logout: "Sign out",
    subject: "Subject", message: "Your message", send: "Send",
    pending: "Sending is not available yet. Your message was not sent.",
  },
};

export function ContactForm({ locale }: { locale: "pt" | "en" }) {
  const text = TEXT[locale];
  // undefined = ainda carregando (no servidor não dá para saber quem está logado)
  const saved = useSyncExternalStore<string | null | undefined>(subscribe, readUser, () => undefined);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  if (saved === undefined) return <main className={styles.page} />;

  const user = saved ? (JSON.parse(saved) as { name: string; email: string }) : null;

  const login = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    writeUser(JSON.stringify({ name: data.get("name"), email: data.get("email") }));
  };

  const send = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // TODO: IMPLEMENTAR O ENVIO para journey.suporte@gmail.com. Hoje nada é enviado.
    // Sugestão: Server Action + Resend, com o e-mail do usuário como "reply-to"
    // e proteção contra spam. Dados: user.name, user.email, subject e message.
    // Depois de implementar, troque o aviso "pending" pela confirmação de envio.
    setPending(true);
  };

  return (
    <main className={styles.page} aria-label={text.title}>
      {!user ? (
        <form key="login" className={styles.form} onSubmit={login}>
          <p>{text.loginLead}</p>
          <label>
            {text.name}
            <input name="name" autoComplete="name" required />
          </label>
          <label>
            {text.email}
            <input name="email" type="email" autoComplete="email" required />
          </label>
          <button type="submit" className={styles.primary}>{text.login}</button>
          <small>{text.demo}</small>
        </form>
      ) : (
        <form key="message" className={styles.form} onSubmit={send}>
          <div className={styles.user}>
            <span className={styles.avatar} aria-hidden="true">{user.name.trim().charAt(0).toUpperCase()}</span>
            <span className={styles.identity}>
              <small>{text.hello}</small>
              <strong>{user.name}</strong>
              <span>{user.email}</span>
            </span>
            <button
              type="button"
              onClick={() => {
                setPending(false);
                writeUser(null);
              }}
            >
              {text.logout}
            </button>
          </div>
          <label>
            {text.subject}
            <input value={subject} onChange={(event) => setSubject(event.target.value)} maxLength={120} required />
          </label>
          <label>
            {text.message}
            <textarea value={message} onChange={(event) => setMessage(event.target.value)} rows={6} maxLength={1500} required />
          </label>
          <button type="submit" className={styles.primary}>{text.send}</button>
          {pending && <p role="status" className={styles.warning}>{text.pending}</p>}
        </form>
      )}
    </main>
  );
}