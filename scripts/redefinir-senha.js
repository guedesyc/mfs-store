// Esqueceu a senha? Apaga só a senha (os produtos ficam). O painel pede uma nova no próximo acesso.
import { db } from '../src/banco.js';
db.exec('DELETE FROM admin; DELETE FROM sessoes;');
console.log('Senha apagada. Abra o painel neste computador para criar outra.');
