// Части TherapyModule (№10): ручки и сервисы обеих концептуализаций случая.
import { ClientConceptController } from './client-concept.controller';
import { ConceptAppendController } from './concept-append.controller';
import { ConceptCaseworkService } from './concept-casework.service';
import { ConceptIndexService } from './concept-index.service';
import { FullConceptController } from './full-concept.controller';
import { FullConceptService } from './full-concept.service';

export const CONCEPT_CONTROLLERS = [
  ConceptAppendController,
  ClientConceptController,
  FullConceptController,
];
export const CONCEPT_PROVIDERS = [
  ConceptCaseworkService,
  ConceptIndexService,
  FullConceptService,
];
