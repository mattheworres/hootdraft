import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import type { DraftSettings } from '../domain/draft';
import type { DraftId } from '../domain/ids';
import { HootDraftApi } from './hootdraft-api';

const settings: DraftSettings = {
  name: 'Owls',
  league: 'NFL',
  style: 'Serpentine',
  rounds: 2,
  draftPassword: null,
  usesDepthCharts: false,
  depthChartPositions: [],
};

function setUp() {
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });

  return { api: TestBed.inject(HootDraftApi), backend: TestBed.inject(HttpTestingController) };
}

// The answer to a create or an update holds the saved row only, so it is not mapped to a Draft
describe('saving a Draft', () => {
  it('gives the ID of a new Draft', async () => {
    const { api, backend } = setUp();
    const created = firstValueFrom(api.createDraft(settings));

    backend.expectOne('api/commish/draft').flush({ success: true, draft: { draft_id: 7 } });

    await expect(created).resolves.toBe(7);
  });

  it('gives nothing for an update or a status change', async () => {
    const { api, backend } = setUp();
    const updated = firstValueFrom(api.updateDraft(7 as DraftId, settings));
    const started = firstValueFrom(api.setDraftStatus(7 as DraftId, 'In Progress'));

    backend.expectOne('api/commish/draft/7').flush({ success: true, draft: { draft_id: 7 } });
    backend
      .expectOne('api/commish/draft/7/status')
      .flush({ success: true, draft: { draft_id: 7 } });

    await expect(updated).resolves.toBeUndefined();
    await expect(started).resolves.toBeUndefined();
  });
});
