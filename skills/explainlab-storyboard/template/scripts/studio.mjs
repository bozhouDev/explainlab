#!/usr/bin/env node
import { execSync } from 'child_process';

execSync('npx remotion studio', { stdio: 'inherit' });
