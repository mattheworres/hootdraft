import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { routes } from '../../app.routes';
import { FooterBar } from './footer-bar';

async function footerAt(url: string) {
  TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
  const fixture = TestBed.createComponent(FooterBar);
  await TestBed.inject(Router).navigateByUrl(url);
  await fixture.whenStable();

  return (fixture.nativeElement as HTMLElement).querySelector('nav');
}

describe('the footer bar', () => {
  it.each(['/draft/7/board', '/draft/7/depth_chart'])('is hidden on %s', async (url) => {
    expect(await footerAt(url)).toBeNull();
  });

  it('shows on a Draft', async () => {
    expect(await footerAt('/draft/7')).not.toBeNull();
  });
});
