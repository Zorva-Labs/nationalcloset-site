#!/usr/bin/env node
// Daily, existing secondary booked_consultation feed; see ga4-offline.mjs.
import { main } from './ga4-offline.mjs';
try{await main('booked')}catch{console.error('Booked consultation export stopped; inspect the private ledger before retrying.');process.exitCode=1;}
