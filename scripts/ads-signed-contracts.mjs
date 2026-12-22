#!/usr/bin/env node
// Daily, existing secondary close_convert_lead feed; see ga4-offline.mjs.
import { main } from './ga4-offline.mjs';
try{await main('signed')}catch{console.error('Signed contract export stopped; inspect the private ledger before retrying.');process.exitCode=1;}
