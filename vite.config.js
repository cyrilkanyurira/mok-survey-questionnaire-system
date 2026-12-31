import {defineConfig,loadEnv} from 'vite';import surveyApi from './survey-api.js';
export default defineConfig(({mode})=>{const env=loadEnv(mode,process.cwd(),'');for(const key of ['DATABASE_URL','SURVEY_PASSWORD','SURVEY_DATA_KEY'])if(!process.env[key]&&env[key])process.env[key]=env[key];return {plugins:[surveyApi()]}});
