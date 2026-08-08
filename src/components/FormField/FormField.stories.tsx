import type { Meta, StoryObj } from '@storybook/react-vite'
import { FormField } from './FormField'
import { Input } from '../Input'
import { Textarea } from '../Textarea'

/*
 * FormField는 Tier 3(Composites)다 — Label/HelperText/ErrorMessage를 조합해 하나의
 * 컨트롤을 배선하는 컴포넌트라, Tier 1(Primitives)과 나란히 두지 않고 별도 그룹으로
 * 분리한다. 그래서 다른 Tier 1 스토리와 달리 실제 Input/Textarea를 그대로 import해서
 * 쓴다 — FormField가 Tier 1을 조합하는 게 이 컴포넌트의 존재 이유이므로, 마크업으로
 * 흉내내는 대신 실제 배선을 보여주는 편이 스토리의 목적에 맞다.
 */
const meta = {
  title: 'Composites/Form/FormField',
  component: FormField,
  tags: ['autodocs'],
  /*
   * 세로로 쌓는 것이 이 컴포넌트의 일이라 폭이 정해지지 않으면 라벨/컨트롤/도움말의
   * 정렬을 볼 수 없다 — Input/Textarea 스토리와 같은 480px 프레임 안에서 검토한다.
   * meta에 두는 이유: 모든 스토리가 같은 프레임을 필요로 하고, 개별 스토리에만
   * 붙이면 새 스토리를 추가할 때마다 빠뜨리게 된다.
   */
  parameters: { fixedWidth: 480 },
  argTypes: {
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
  },
  args: {
    label: '이메일',
    helperText: '회사 이메일 주소를 입력하세요',
    // Meta의 args가 요구하는 필수 children 자리를 채우는 placeholder다. 모든
    // 스토리가 자기 render에서 실제 children을 JSX로 직접 얹으므로(Button 스토리와
    // 같은 관례) 이 값은 실제로 렌더되지 않는다 — JSX children은 항상 spread된
    // props.children을 덮어쓴다.
    children: <input />,
  },
} satisfies Meta<typeof FormField>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {
  render: (args) => (
    <FormField {...args}>
      <Input placeholder="you@example.com" />
    </FormField>
  ),
}

export const Required: Story = {
  args: { isRequired: true },
  render: (args) => (
    <FormField {...args}>
      <Input placeholder="you@example.com" />
    </FormField>
  ),
}

/**
 * errorMessage가 helperText를 대신한다 — 둘을 동시에 넘겨도 도움말은 렌더되지 않는다.
 *
 * Input에 isInvalid를 따로 넘기지 않았는데도 빨간 테두리가 보인다 — FormField가
 * 주입하는 aria-invalid를 Input이 자기 isInvalid와 함께 읽어 data-invalid(시각
 * 상태)까지 반영하기 때문이다(리뷰 라운드 1 I2). 수정 전에는 aria-invalid="true"만
 * 붙고 시각적으로는 유효해 보이는 상태였다 — 지금은 이 스토리 그대로가 고쳐진
 * 모습이다.
 */
export const Invalid: Story = {
  args: { errorMessage: '이메일 형식이 올바르지 않습니다' },
  render: (args) => (
    <FormField {...args}>
      <Input defaultValue="not-an-email" />
    </FormField>
  ),
}

/**
 * `isDisabled`는 라벨과 컨트롤을 함께 흐리게 만든다. Label은 htmlFor로 컨트롤을
 * 가리킬 뿐 감싸지 않아 그 상태를 스스로 알 수 없어서, Tier 1이 열어둔
 * `data-disabled` 훅을 FormField가 대신 얹어준다(최종 리뷰 I4). 이 스토리가 없던
 * 때는 흐려진 입력창 옆에 멀쩡한 대비의 라벨이 남았다.
 */
export const Disabled: Story = {
  args: { isDisabled: true },
  render: (args) => (
    <FormField {...args}>
      <Input placeholder="you@example.com" />
    </FormField>
  ),
}

/*
 * 라벨이 접근성 트리에는 남아 스크린리더는 이름을 그대로 읽지만, 화면에서는 보이지
 * 않는다 — placeholder만으로 충분한 좁은 레이아웃(예: 검색창, 인라인 필터) 용도.
 */
export const HiddenLabel: Story = {
  render: (args) => (
    <FormField {...args} hideLabel>
      <Input placeholder="you@example.com" />
    </FormField>
  ),
}

export const WithTextarea: Story = {
  args: { label: '자기소개', helperText: '최대 500자' },
  render: (args) => (
    <FormField {...args}>
      <Textarea placeholder="자유롭게 작성하세요" rows={4} />
    </FormField>
  ),
}

/*
 * size는 라벨 크기만 바꾼다 — 컨트롤 자체 크기는 Input의 size로 별도 지정해야 한다
 * (FormField가 대신 정하지 않는다).
 */
export const Sizes: Story = {
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'flex-start' }}>
      <FormField label="이메일" helperText="도움말" size="sm">
        <Input size="sm" placeholder="sm" />
      </FormField>
      <FormField label="이메일" helperText="도움말" size="md">
        <Input size="md" placeholder="md" />
      </FormField>
      <FormField label="이메일" helperText="도움말" size="lg">
        <Input size="lg" placeholder="lg" />
      </FormField>
    </div>
  ),
}

/** 소비자가 넘긴 id/aria-describedby는 FormField의 주입보다 우선한다(id는 그대로 유지, aria-describedby는 병합) */
export const ConsumerSuppliedIds: Story = {
  args: { helperText: '도움말' },
  render: (args) => (
    <FormField {...args}>
      <Input id="email-field" aria-describedby="external-hint" placeholder="you@example.com" />
    </FormField>
  ),
}
