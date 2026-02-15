#!/usr/bin/env node
import { Command } from 'commander';
import { authorize } from './auth.js';
import {
  getFreeBusy,
  findAvailableSlots,
  interpretWindow,
  filterByTimeOfDay,
  parseWorkHours,
  createCalendarEvent,
} from './calendar.js';
import { createGmailDraft, createEmailBody } from './gmail.js';
import { DateTime } from 'luxon';

const program = new Command();

program
  .name('scheduler-agent')
  .description('CLI per automatizzare scheduling di email e calendario')
  .version('1.0.0');

program
  .command('propose')
  .description('Propone slot per un incontro e crea una bozza Gmail')
  .requiredOption('--to <email>', 'Email del destinatario')
  .requiredOption('--duration <minutes>', 'Durata in minuti', parseInt)
  .option('--window <description>', 'Finestra temporale (es. "next week afternoons")', 'next 7 days')
  .option('--workHours <hours>', 'Orario di lavoro (es. "09:00-18:00")', '09:00-18:00')
  .action(async (options) => {
    try {
      console.log('🔐 Autenticazione in corso...');
      const auth = await authorize();

      console.log('📅 Ricerca slot disponibili...');

      // Parse window and work hours
      const { start: timeMin, end: timeMax } = interpretWindow(options.window);
      const workHours = parseWorkHours(options.workHours);

      // Get free/busy data
      const busyPeriods = await getFreeBusy(auth, timeMin, timeMax);

      // Find available slots
      let availableSlots = findAvailableSlots(
        busyPeriods,
        timeMin,
        timeMax,
        options.duration,
        workHours
      );

      // Filter by time of day if specified
      availableSlots = filterByTimeOfDay(availableSlots, options.window);

      if (availableSlots.length === 0) {
        console.error('❌ Nessuno slot disponibile trovato');
        process.exit(1);
      }

      // Take top 3 slots
      const proposedSlots = availableSlots.slice(0, 3);

      console.log('\n✅ Slot proposti:');
      proposedSlots.forEach((slot, idx) => {
        const dateStr = slot.start.toFormat('EEEE d MMMM yyyy HH:mm', { locale: 'it' });
        const isoStr = slot.start.toISO();
        console.log(`  ${idx + 1}. ${dateStr} (${isoStr})`);
      });

      // Create email draft
      console.log('\n📧 Creazione bozza Gmail...');
      const { subject, body } = createEmailBody(proposedSlots);
      const draft = await createGmailDraft(auth, options.to, subject, body);

      console.log('\n✉️  Bozza creata:');
      console.log(`  Draft ID: ${draft.id}`);
      console.log(`  Subject: ${subject}`);
      console.log(`\n${body}`);
      console.log('\n✨ Controlla la bozza in Gmail e inviala quando sei pronto!');
    } catch (error) {
      console.error('❌ Errore:', error instanceof Error ? error.message : error);
      process.exit(1);
    }
  });

program
  .command('book')
  .description('Prenota un evento su Calendar e invia invito')
  .requiredOption('--to <email>', 'Email del destinatario')
  .requiredOption('--start <datetime>', 'Data/ora inizio in formato ISO (es. 2025-12-30T14:00:00)')
  .requiredOption('--duration <minutes>', 'Durata in minuti', parseInt)
  .requiredOption('--title <title>', 'Titolo evento')
  .action(async (options) => {
    try {
      console.log('🔐 Autenticazione in corso...');
      const auth = await authorize();

      console.log('📅 Creazione evento...');

      // Parse start datetime
      const startDateTime = DateTime.fromISO(options.start, { zone: 'Europe/Rome' });

      if (!startDateTime.isValid) {
        console.error('❌ Formato data non valido. Usa formato ISO (es. 2025-12-30T14:00:00)');
        process.exit(1);
      }

      // Create calendar event
      const event = await createCalendarEvent(
        auth,
        options.title,
        startDateTime,
        options.duration,
        options.to
      );

      console.log('\n✅ Evento creato:');
      console.log(`  Titolo: ${event.summary}`);
      console.log(`  Inizio: ${startDateTime.toFormat('EEEE d MMMM yyyy HH:mm', { locale: 'it' })}`);
      console.log(`  Fine: ${startDateTime.plus({ minutes: options.duration }).toFormat('HH:mm')}`);
      console.log(`  Partecipante: ${options.to}`);
      console.log(`  Event ID: ${event.id}`);
      console.log(`  Link: ${event.htmlLink}`);
      console.log('\n📧 Invito inviato al partecipante!');
    } catch (error) {
      console.error('❌ Errore:', error instanceof Error ? error.message : error);
      process.exit(1);
    }
  });

program.parse();
