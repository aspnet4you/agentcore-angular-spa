import { TestBed } from '@angular/core/testing';
import { Agentcore } from './agentcore';

describe('Agentcore', () => {
  let service: Agentcore;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(Agentcore);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
