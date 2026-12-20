import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { ScoreGauge } from '@/components/ui/ScoreGauge';
import VerifyPage from '@/pages/VerifyPage';
import '@/i18n';

describe('ScoreGauge', () => {
  it('renders score and High confidence label for >= 75', () => {
    render(<ScoreGauge score={88} />);
    expect(screen.getByText('88')).toBeInTheDocument();
    expect(screen.getByText(/High confidence/i)).toBeInTheDocument();
  });

  it('renders Low confidence label for < 50', () => {
    render(<ScoreGauge score={32} />);
    expect(screen.getByText('32')).toBeInTheDocument();
    expect(screen.getByText(/Low confidence/i)).toBeInTheDocument();
  });
});

describe('VerifyPage', () => {
  it('renders form and validates a seeded claim hash', async () => {
    render(
      <MemoryRouter>
        <VerifyPage />
      </MemoryRouter>
    );
    expect(screen.getByLabelText(/Claim ID/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Verify/i }));
    expect(await screen.findByText('VALID')).toBeInTheDocument();
  });

  it('flags tampered short hash clearly', async () => {
    render(
      <MemoryRouter>
        <VerifyPage />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByText(/Simulate tampered hash/i));
    expect(await screen.findByText('TAMPERED')).toBeInTheDocument();
  });
});
