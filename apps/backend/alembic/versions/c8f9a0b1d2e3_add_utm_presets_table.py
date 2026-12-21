"""add_utm_presets_table

Revision ID: c8f9a0b1d2e3
Revises: 70c67d672e40
Create Date: 2026-12-21 00:40:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'c8f9a0b1d2e3'
down_revision: Union[str, Sequence[str], None] = '70c67d672e40'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'utm_presets',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(), nullable=False),
        sa.Column('org_id', sa.Integer(), nullable=False),
        sa.Column('created_by', sa.Integer(), nullable=False),
        sa.Column('utm_source', sa.String(), nullable=True),
        sa.Column('utm_medium', sa.String(), nullable=True),
        sa.Column('utm_campaign', sa.String(), nullable=True),
        sa.Column('utm_term', sa.String(), nullable=True),
        sa.Column('utm_content', sa.String(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('(CURRENT_TIMESTAMP)'), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('(CURRENT_TIMESTAMP)'), nullable=True),
        sa.ForeignKeyConstraint(['created_by'], ['users.id']),
        sa.ForeignKeyConstraint(['org_id'], ['organizations.id']),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_utm_presets_id'), 'utm_presets', ['id'], unique=False)
    op.create_index(op.f('ix_utm_presets_org_id'), 'utm_presets', ['org_id'], unique=False)


def downgrade() -> None:
    op.drop_index(op.f('ix_utm_presets_org_id'), table_name='utm_presets')
    op.drop_index(op.f('ix_utm_presets_id'), table_name='utm_presets')
    op.drop_table('utm_presets')
